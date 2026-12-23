import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import {CodeBuildStep, CodePipeline, CodePipelineSource} from "aws-cdk-lib/pipelines";
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import * as codecommit from 'aws-cdk-lib/aws-codecommit';
import { PipelineType } from 'aws-cdk-lib/aws-codepipeline';
import * as iam from 'aws-cdk-lib/aws-iam'
import * as lambda from 'aws-cdk-lib/aws-lambda';

interface LambdaCICDStackProps extends StackProps {
  stackName: string,
  repository: codecommit.IRepository;
  lambdaFunction: lambda.Function;
}

// Stack to setup CI/CD for Lambda function
export class LambdaCICDStack extends Stack {
  constructor(scope: Construct, id: string, props: LambdaCICDStackProps) {
    super(scope, id, props);

    // Custom Policy for the CodeBuild
    const codeBuildPolicy = new iam.PolicyStatement()
    
    // Adding permissions to policy 
    codeBuildPolicy.addActions( "lambda:UpdateFunctionCode", "lambda:ListFunctions", "lambda:GetFunction")
    
    // Scoped to the one function this pipeline deploys
    codeBuildPolicy.addResources(props.lambdaFunction.functionArn);

    // CI/CD Pipeline
    new CodePipeline(this, `${props.stackName}-pipeline`, {
      pipelineName: `${props.stackName}-pipeline`,
      // V2 bills per action minute (100 free/month), cheaper than V1's $1/month for a rarely run pipeline
      pipelineType: PipelineType.V2,
      selfMutation: false,
      synth: new CodeBuildStep('Deployment', {
            input: CodePipelineSource.codeCommit(props.repository, 'main'),
            // Build on the same Node major as the Lambda runtime, not the image default
            partialBuildSpec: codebuild.BuildSpec.fromObject({
              phases: { install: { 'runtime-versions': { nodejs: '26' } } }
            }),
            // npm ci installs exactly what package-lock.json pins and fails if it is out of date
            installCommands: ['npm ci'],
            commands: ['npm run build',
                  'zip -r -j function.zip dist/*',
                  `aws lambda update-function-code --function-name ${props.lambdaFunction.functionName} --zip-file fileb://function.zip`
              ],
            primaryOutputDirectory: '.',
            rolePolicyStatements: [codeBuildPolicy],
          }
        )
    });
  }
}
