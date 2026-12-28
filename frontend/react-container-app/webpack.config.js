const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CompressionPlugin = require('compression-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const { container: { ModuleFederationPlugin }, DefinePlugin, WebpackError } = require('webpack');
const path = require('path');
const zlib = require('zlib');
const deps = require('./package.json').dependencies;

const reactCatalogAppUrl = process.env.REACT_CATALOG_APP || 'http://localhost:8081';
const angularOrdersAppUrl = process.env.ANGULAR_ORDERS_APP || 'http://localhost:8082';

// The Cognito user pool the CDK creates; Amplify Hosting sets these on the build
const COGNITO = ['COGNITO_REGION', 'COGNITO_USER_POOL_ID', 'COGNITO_CLIENT_ID'];

const missingForProduction = () =>
  ['REACT_CATALOG_APP', 'ANGULAR_ORDERS_APP', 'CATALOG_API', 'ORDERS_API', ...COGNITO].filter((name) => !process.env[name]);

// Production builds must not silently load the remotes from localhost or ship without a CSP
const requireInProduction = (production) => ({
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('RequireInProduction', (compilation) => {
      const missing = missingForProduction();
      if (production && missing.length > 0) {
        compilation.errors.push(new WebpackError(`Set ${missing.join(', ')} for production builds (e.g. http://localhost:8081, http://localhost:8082 and the two API URLs for a local build)`));
      }
    });
  }
});

// Only the remotes may run scripts on this page, since it holds the Cognito tokens
const contentSecurityPolicy = () => {
  const origin = (url) => new URL(url).origin;
  const remotes = [reactCatalogAppUrl, angularOrdersAppUrl].map(origin).join(' ');
  const apis = [process.env.CATALOG_API, process.env.ORDERS_API].map(origin).join(' ');
  const region = process.env.COGNITO_REGION;
  const cognito = `https://cognito-idp.${region}.amazonaws.com${region.startsWith('cn-') ? '.cn' : ''}`;
  return [
    "default-src 'self'",
    `script-src 'self' ${remotes}`,
    `connect-src 'self' ${apis} ${cognito}`,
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
      // Loopback only; the default listens on every network interface
      host: '127.0.0.1',
      port: 8080,
      // Deep links such as /orders/history must load index.html
      historyApiFallback: true
    },
    output: {
      // Absolute, so the bundle still loads when the page URL is /orders/history
      publicPath: '/',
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
      new DefinePlugin(Object.fromEntries(['COGNITO_USER_POOL_ID', 'COGNITO_CLIENT_ID'].map((name) => [name, JSON.stringify(process.env[name] || '')]))),
      new ModuleFederationPlugin({
        remotes: {
          reactCatalogApp: `reactCatalogApp@${reactCatalogAppUrl}/remoteEntry.js`,
          angularOrdersApp: `angularOrdersApp@${angularOrdersAppUrl}/remoteEntry.js`
        },
        // One React for the page; a second copy breaks hooks in the remote components
        shared: {
          'react': { singleton: true, requiredVersion: deps['react'] },
          'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
          // One router for the page, so the Catalog app's routes and links work inside this one
          'react-router': { singleton: true, requiredVersion: deps['react-router'] }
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
