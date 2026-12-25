const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CompressionPlugin = require('compression-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const { container: { ModuleFederationPlugin }, WebpackError } = require('webpack');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const deps = require('./package.json').dependencies;

const reactChartsDataAppUrl = process.env.REACT_CHARTS_DATA_APP || 'http://localhost:8081';
const angularChartsAppUrl = process.env.ANGULAR_CHARTS_APP || 'http://localhost:8082';

// Region of the Cognito user pool, read from the config Amplify generates
const cognitoRegion = () => {
  const file = path.join(__dirname, 'src', 'aws-exports.js');
  const match = fs.existsSync(file) && fs.readFileSync(file, 'utf8').match(/["']?aws_cognito_region["']?\s*:\s*["']([a-z0-9-]+)["']/);
  return match ? match[1] : undefined;
};

const missingForProduction = () => [
  ...['REACT_CHARTS_DATA_APP', 'ANGULAR_CHARTS_APP', 'CHARTS_BACKEND_API'].filter((name) => !process.env[name]),
  ...(cognitoRegion() ? [] : ['aws_cognito_region in src/aws-exports.js'])
];

// Production builds must not silently load the remotes from localhost or ship without a CSP
const requireInProduction = (production) => ({
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('RequireInProduction', (compilation) => {
      const missing = missingForProduction();
      if (production && missing.length > 0) {
        compilation.errors.push(new WebpackError(`Set ${missing.join(', ')} for production builds (e.g. http://localhost:8081, http://localhost:8082 and the API URL for a local build)`));
      }
    });
  }
});

// Only the remotes may run scripts on this page, since it holds the Cognito tokens
const contentSecurityPolicy = () => {
  const origin = (url) => new URL(url).origin;
  const remotes = [reactChartsDataAppUrl, angularChartsAppUrl].map(origin).join(' ');
  const region = cognitoRegion();
  const dnsSuffix = `amazonaws.com${region.startsWith('cn-') ? '.cn' : ''}`;
  // cognito-idp signs the user in; cognito-identity is called by fetchAuthSession when an identity pool exists
  const cognito = `https://cognito-idp.${region}.${dnsSuffix} https://cognito-identity.${region}.${dnsSuffix}`;
  return [
    "default-src 'self'",
    `script-src 'self' ${remotes}`,
    `connect-src 'self' ${origin(process.env.CHARTS_BACKEND_API)} ${cognito}`,
    // The remotes and Angular inject <style> tags at runtime
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    `font-src 'self' data: https://fonts.gstatic.com ${remotes}`,
    `img-src 'self' data: ${remotes}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');
};

module.exports = (env, argv) => {
  // Dev builds use eval source maps and the dev server's websocket, which a CSP would block
  const production = (argv.mode || 'production') === 'production';
  const csp = production && missingForProduction().length === 0 ? contentSecurityPolicy() : undefined;

  return {
    entry: './src/index',
    mode: production ? 'production' : 'development',
    devServer: {
      static: {
        directory: path.join(__dirname, 'build'),
      },
      port: 8080,
    },
    output: {
      publicPath: 'auto',
      path: path.resolve(__dirname, 'build')
    },
    optimization: {
      minimize: production,
    },
    module: {
      rules: [
        {
          test: /\.[jt]sx?$/,
          loader: 'ts-loader',
          exclude: /node_modules/,
        },
        {
          test: /\.(css)$/,
          use: [MiniCssExtractPlugin.loader, "css-loader"],
        },
        {
          test: /\.(png|svg|jpg|jpeg|gif|ico)$/,
          exclude: /node_modules/,
          type: 'asset/resource'
        }
      ],
    },
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
    },
    plugins: [
      new ModuleFederationPlugin({
        remotes: {
          reactChartsDataApp: `reactChartsDataApp@${reactChartsDataAppUrl}/remoteEntry.js`,
          angularChartsApp: `angularChartsApp@${angularChartsAppUrl}/remoteEntry.js`
        },
        // One React for the page; a second copy breaks hooks in the remote components
        shared: {
          'react': { singleton: true, requiredVersion: deps['react'] },
          'react-dom': { singleton: true, requiredVersion: deps['react-dom'] }
        },
      }),
      new CopyWebpackPlugin({
        patterns: [
          {
            from: "*.png",
            to: "./",
            context: "public",
          },
        ],
      }),
      new MiniCssExtractPlugin({
        filename: 'style.[contenthash].css'
      }),
      new HtmlWebpackPlugin({
        template: './public/index.html',
        meta: csp ? { 'Content-Security-Policy': { 'http-equiv': 'Content-Security-Policy', content: csp } } : {}
      }),
      // Brotli at quality 11 is slow, so it only runs for production builds
      production && new CompressionPlugin({
        filename: "[path][base].br",
        algorithm: "brotliCompress",
        test: /\.(js|css|html|svg)$/,
        compressionOptions: {
          params: {
            [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
          },
        },
        threshold: 10240,
        minRatio: 0.8,
        deleteOriginalAssets: false,
      }),
      requireInProduction(production)
    ],
  };
};
