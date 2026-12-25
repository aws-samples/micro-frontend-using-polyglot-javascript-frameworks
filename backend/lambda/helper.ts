import type { GetCommandInput, PutCommandInput } from '@aws-sdk/lib-dynamodb';

// Chart fields the API reads and writes. The partition key is never taken from the request.
export const CHART_FIELDS = ['mobilePhones', 'cameras', 'laptops', 'chairs', 'tables', 'wardrobes', 'jeans', 'shirts', 'shoes'];

export type ChartsData = Record<string, number>;

// Every chart field must be a non-negative whole number; other keys (e.g. userId) are ignored.
// DynamoDB's marshaller refuses numbers above 2^53, so those must be rejected here, not with a 500.
export function parseChartsData(body: unknown): { data: ChartsData } | { invalidFields: string[] } {
    const input = (body !== null && typeof body === 'object' && !Array.isArray(body) ? body : {}) as Record<string, unknown>;

    const invalidFields = CHART_FIELDS.filter((field) => {
      const value = input[field];
      return !Number.isSafeInteger(value) || (value as number) < 0;
    });

    if (invalidFields.length > 0) {
      return { invalidFields };
    }

    const data: ChartsData = {};
    CHART_FIELDS.forEach((field) => {
      data[field] = input[field] as number;
    });
    return { data };
}

export  function getChartsDataQuery(userId: string): GetCommandInput{
    return {
      TableName: process.env.TABLE_NAME || 'charts',
      Key: {userId: userId}
    }
}

// The whole row is rewritten on every save, so one put covers both create and update
export function createChartsDataQuery(userId: string, chartsData: ChartsData): PutCommandInput{
    return {
      TableName: process.env.TABLE_NAME || 'charts',
      Item: { ...chartsData, userId: userId }
    }
}
