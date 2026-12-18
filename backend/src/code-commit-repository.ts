import { IgnoreMode, Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as codecommit from 'aws-cdk-lib/aws-codecommit';
import { Asset } from 'aws-cdk-lib/aws-s3-assets';

// The first commit must match a clean clone, so local install, build and Amplify output stays out
const LOCAL_ONLY_FILES = ['node_modules', 'package-lock.json', 'build', 'dist', '.angular', 'amplify', 'aws-exports.js', 'amplifyconfiguration.json'];

interface CodeRepositoryStackProps extends StackProps {
    stackName?: string,
    repositoryName?: string
    sourceCodePath?: string
}

// Stack to setup CodeCommit repository
export class CodeRepositoryStack extends Stack {
    public readonly repository: codecommit.IRepository;
    constructor(scope: Construct, id: string, props?: CodeRepositoryStackProps) {
      super(scope, id, props);
  
        const sourceCode = new Asset(this, `${props?.stackName}-source-code`, {
            path: `${props?.sourceCodePath}`,
            exclude: LOCAL_ONLY_FILES,
            ignoreMode: IgnoreMode.GIT
        });

        // New Repository and pushing code from source directory
        this.repository = new codecommit.Repository(this, `${props?.stackName}-repository`, {
            repositoryName: props?.repositoryName || 'code-repository',
            code: codecommit.Code.fromAsset(sourceCode, 'main')
        });
    }
}
          
        