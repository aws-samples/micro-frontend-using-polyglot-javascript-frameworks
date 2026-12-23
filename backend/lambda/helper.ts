import type { GetCommandInput, PutCommandInput, UpdateCommandInput } from '@aws-sdk/lib-dynamodb';

// Chart fields the API reads and writes. The partition key is never taken from the request.
export const CHART_FIELDS = ['mobilePhones', 'cameras', 'laptops', 'chairs', 'tables', 'wardrobes', 'jeans', 'shirts', 'shoes'];

export type ChartsData = Record<string, unknown>;

export  function getChartsDataQuery(userId: string): GetCommandInput{
    return {
      TableName: process.env.TABLE_NAME || 'charts',
      Key: {userId: userId}
    }
}
  
export function updateChartsDataQuery(userId: string, chartsData: ChartsData): UpdateCommandInput{
    return {
      TableName: process.env.TABLE_NAME || 'charts',
      Key: {userId: userId},
      UpdateExpression: `set mobilePhones = :mobilePhones , 
        cameras = :cameras , laptops = :laptops , 
        chairs = :chairs , tables = :tables , 
        wardrobes = :wardrobes , jeans = :jeans , 
        shirts = :shirts , shoes = :shoes`,
      ExpressionAttributeValues: {
        ":mobilePhones": chartsData.mobilePhones,
        ":cameras": chartsData.cameras,
        ":laptops": chartsData.laptops,
        ":chairs": chartsData.chairs,
        ":tables": chartsData.tables,
        ":wardrobes": chartsData.wardrobes,
        ":jeans": chartsData.jeans,
        ":shirts": chartsData.shirts,
        ":shoes": chartsData.shoes,
      }
    }
}

// Item for a brand new row, built field by field so the caller cannot write arbitrary attributes
export function createChartsDataQuery(userId: string, chartsData: ChartsData): PutCommandInput{
    const item: ChartsData = {userId: userId}
    CHART_FIELDS.forEach((field) => {
      item[field] = chartsData[field]
    })

    return {
      TableName: process.env.TABLE_NAME || 'charts',
      Item: item
    }
}
