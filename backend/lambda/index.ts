import type { Handler } from 'aws-lambda';
import serverless from 'serverless-http';
import express from 'express';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

// Using the helper functions
import * as helpers from './helper';

const app = express();
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Creating AWS DynamoDB client
const dynamo = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// Browser origins allowed to read the API response, set by the CDK stack
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

// Echoes the request origin only when it is allowed, so a rogue site gets no readable response
function setCorsHeaders(req: express.Request, res: express.Response) {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.indexOf(origin) !== -1) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}

type AuthorizedRequest = express.Request & {
  requestContext?: { authorizer?: { claims?: { sub?: string } } };
};

// The caller identity comes from the Cognito authorizer, never from the request path or body.
// serverless-http copies event.requestContext onto the express request.
function getUserId(req: express.Request): string | undefined {
  return (req as AuthorizedRequest).requestContext?.authorizer?.claims?.sub;
}

// Get API
app.get('/charts', async (req, res) => {

   setCorsHeaders(req, res);

   // Getting userId from the verified Cognito claims
   const userId = getUserId(req);

   if (!userId) {
      res.status(401).send(JSON.stringify({ message: 'Unauthorized' }))
      return
   }

   // Setting up DynamoDB query
   const findQueryParams = helpers.getChartsDataQuery(userId)

   try {
       // Getting chart data from DynamoDB
       const result = await dynamo.send(new GetCommand(findQueryParams));
      
       // Returning result if Item is found
       if(result.Item){
          res.status(200).send(JSON.stringify(result.Item))
       } else {
          res.status(204).send(JSON.stringify({}))
       }
   } catch (err) {
       // Returning generic error message if something goes wrong
       console.error('Failed to read charts data', err);
       res.status(500).send('Something went wrong!')
   }
});

// Post API
app.post('/charts', async (req, res) => {

    setCorsHeaders(req, res);

    // Getting userId from the verified Cognito claims
    const userId = getUserId(req);

    if (!userId) {
      res.status(401).send(JSON.stringify({ message: 'Unauthorized' }))
      return
    }

    // Fetching body from the API request. Any userId in the body is ignored.
    // Express 5 leaves req.body undefined when no body parser matched.
    const chartsData = req.body ?? {};

    // Setting up DynamoDB Query parameters
    const findQueryParams = helpers.getChartsDataQuery(userId)

    // Setting up DynamoDB Update parameters
    const updateQueryParams = helpers.updateChartsDataQuery(userId, chartsData)
    
    try {

      // Checking if the chart data exists for the user
      const data = await dynamo.send(new GetCommand(findQueryParams));
      
      // Updating the charts data if data is found
      if(data.Item) {
        await dynamo.send(new UpdateCommand(updateQueryParams));
      } else {  // Creating the charts data if data is not found
        await dynamo.send(new PutCommand(helpers.createChartsDataQuery(userId, chartsData)));
      }

      // Returning success message
      res.status(200).send('ChartsData saved successfully')
    } catch(err) {
      // Returning generic error message if something goes wrong
      console.error('Failed to save charts data', err);
      res.status(500).send('Something went wrong!')
    }
})

// Replaces Express's default error page, which includes the stack trace (e.g. on malformed JSON)
app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  // Body parser errors run before the routes, so CORS headers are not set yet
  setCorsHeaders(req, res);

  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    res.status(status).json({ message: 'Bad request' });
    return;
  }

  console.error('Unhandled error', err);
  res.status(500).json({ message: 'Something went wrong!' });
});

export const handler: Handler = serverless(app)
