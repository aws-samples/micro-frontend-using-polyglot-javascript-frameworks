import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib';
import { CfnApp, CfnBranch } from 'aws-cdk-lib/aws-amplify';
import { IRepository } from 'aws-cdk-lib/aws-codecommit';
import { Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export type AppKey = 'container' | 'catalog' | 'orders';

const APPS: Record<AppKey, { name: string; output: string; spa: boolean }> = {
  container: { name: 'react-container-app', output: 'build', spa: true },
  catalog: { name: 'react-catalog-app', output: 'build', spa: false },
  orders: { name: 'angular-orders-app', output: 'dist', spa: false }
};

const BRANCH = 'main';

// Each repository holds only its app folder, so the root .nvmrc is not there; Node 26 needs libatomic on this image
const buildSpec = (output: string) => [
  'version: 1',
  'frontend:',
  '  phases:',
  '    preBuild:',
  '      commands:',
  '        - sudo dnf install -y libatomic',
  '        - nvm install 26 && nvm use 26',
  '        - npm ci',
  '    build:',
  '      commands:',
  '        - npm run build',
  '  artifacts:',
  `    baseDirectory: ${output}`,
  '    files:',
  "      - '**/*'"
].join('\n');

// Any path that is not a file gets index.html, so deep links such as /orders/history load the container
const SPA_REWRITE = {
  source: '</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>',
  target: '/index.html',
  status: '200'
};

interface HostingAppsProps extends StackProps {
  repositories: Record<AppKey, IRepository>;
}

// One Amplify Hosting app per micro-frontend, built from its own CodeCommit repository.
// The branches live in their own stack, because their build variables need the APIs, and the APIs need these domains.
export class HostingAppsStack extends Stack {
  public readonly apps = {} as Record<AppKey, CfnApp>;

  constructor(scope: Construct, id: string, props: HostingAppsProps) {
    super(scope, id, props);

    const role = new Role(this, 'AmplifyRole', { assumedBy: new ServicePrincipal('amplify.amazonaws.com') });

    for (const key of Object.keys(APPS) as AppKey[]) {
      const { name, output, spa } = APPS[key];
      const repository = props.repositories[key];
      repository.grantPull(role);
      this.apps[key] = new CfnApp(this, key, {
        name,
        repository: repository.repositoryCloneUrlHttp,
        iamServiceRole: role.roleArn,
        platform: 'WEB',
        buildSpec: buildSpec(output),
        environmentVariables: [{ name: '_CUSTOM_IMAGE', value: 'amplify:al2023' }],
        customRules: spa ? [SPA_REWRITE] : []
      });
    }
  }

  // The branch URL is known as soon as the app exists
  origin(key: AppKey): string {
    return `https://${BRANCH}.${this.apps[key].attrDefaultDomain}`;
  }
}

interface HostingBranchesProps extends StackProps {
  hosting: HostingAppsStack;
  environment: Record<AppKey, Record<string, string>>;
}

// The main branch of each app, with the build variables it needs; every push to it builds and deploys
export class HostingBranchesStack extends Stack {
  constructor(scope: Construct, id: string, props: HostingBranchesProps) {
    super(scope, id, props);

    for (const key of Object.keys(APPS) as AppKey[]) {
      const app = props.hosting.apps[key];
      new CfnBranch(this, key, {
        appId: app.attrAppId,
        branchName: BRANCH,
        enableAutoBuild: true,
        environmentVariables: Object.entries(props.environment[key]).map(([name, value]) => ({ name, value }))
      });
      // Creating a branch does not build it; run this once after the first deploy
      new CfnOutput(this, `${key}FirstBuild`, {
        value: `aws amplify start-job --region ${this.region} --app-id ${app.attrAppId} --branch-name ${BRANCH} --job-type RELEASE`
      });
    }

    new CfnOutput(this, 'StoreUrl', { value: props.hosting.origin('container') });
  }
}
