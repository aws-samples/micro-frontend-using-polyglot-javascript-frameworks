const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CompressionPlugin = require('compression-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const MinimizerPlugin = require('minimizer-webpack-plugin');
const { container: { ModuleFederationPlugin }, WebpackError } = require('webpack');
const path = require('path');
const zlib = require('zlib');
const deps = require('./package.json').dependencies;

const reactChartsDataApp = `reactChartsDataApp@${process.env.REACT_CHARTS_DATA_APP || 'http://localhost:8081'}/remoteEntry.js`
const angularChartsApp = `angularChartsApp@${process.env.ANGULAR_CHARTS_APP || 'http://localhost:8082'}/remoteEntry.js`

// Production builds must not silently load the remotes from localhost
const requireEnvInProduction = (names) => ({
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('RequireEnvInProduction', (compilation) => {
      const missing = names.filter((name) => !process.env[name]);
      if (compiler.options.mode === 'production' && missing.length > 0) {
        compilation.errors.push(new WebpackError(`Set ${missing.join(', ')} for production builds (e.g. http://localhost:8081 and http://localhost:8082 for a local build)`));
      }
    });
  }
});

module.exports = {
  entry: './src/index',
  mode: 'production',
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
    minimize: true,
    // webpack 5.112+ default minifier breaks React 19's production build (blank page), so use Terser
    minimizer: [new MinimizerPlugin()],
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
        reactChartsDataApp: reactChartsDataApp,
        angularChartsApp: angularChartsApp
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
    }),
    new CompressionPlugin({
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
    requireEnvInProduction(['REACT_CHARTS_DATA_APP', 'ANGULAR_CHARTS_APP'])
  ],
};
