const ModuleFederationPlugin = require("webpack/lib/container/ModuleFederationPlugin");
const mf = require("@angular-architects/module-federation/webpack");
const path = require("path");
const webpack = require("webpack");
const share = mf.share;

// Angular's license-webpack-plugin 4.0.2 crashes on webpack 5.112+ shared-module ids ("name@version|path")
patchLicenseWebpackPlugin();

function patchLicenseWebpackPlugin() {
  let iteratorPath;
  try {
    iteratorPath = require.resolve('license-webpack-plugin/dist/WebpackInnerModuleIterator', {
      paths: [path.dirname(require.resolve('@angular-devkit/build-angular/package.json'))]
    });
  } catch {
    return;
  }
  const { WebpackInnerModuleIterator } = require(iteratorPath);
  const getActualFilename = WebpackInnerModuleIterator.prototype.getActualFilename;
  WebpackInnerModuleIterator.prototype.getActualFilename = function (filename) {
    if (typeof filename === 'string' && filename.startsWith('provide module') && !filename.includes('=')) {
      return filename.slice(filename.lastIndexOf('|') + 1);
    }
    return getActualFilename.call(this, filename);
  };
}

const sharedMappings = new mf.SharedMappings();
sharedMappings.register(
  path.join(__dirname, 'tsconfig.json'),
  [/* mapped paths to share */]);

module.exports = {
  output: {
    uniqueName: "ordersApp",
    publicPath: "auto",
    scriptType: 'text/javascript'
  },
  optimization: {
    runtimeChunk: false
  },
  resolve: {
    alias: {
      ...sharedMappings.getAliases(),
    }
  },
  experiments: {
    outputModule: true
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "angularOrdersApp",
      filename: "remoteEntry.js",
      exposes: {
        './OrdersApp': './src/mountApp.ts',
        './OrderWidget': './src/mountOrderWidget.ts'
      },
      shared: share({
        "@angular/core": { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        "@angular/common": { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        "@angular/common/http": { singleton: true, strictVersion: true, requiredVersion: 'auto' },
        "@angular/router": { singleton: true, strictVersion: true, requiredVersion: 'auto' },

        ...sharedMappings.getDescriptors()
      })

    }),
    sharedMappings.getPlugin(),
    new webpack.DefinePlugin({
      'ORDERS_API_URL': JSON.stringify(process.env.ORDERS_API || 'http://localhost:3002'),
    }),
    requireEnvInProduction(['ORDERS_API'])
  ],
};

// Production builds must not silently call localhost
function requireEnvInProduction(names) {
  return {
    apply(compiler) {
      compiler.hooks.thisCompilation.tap('RequireEnvInProduction', (compilation) => {
        const missing = names.filter((name) => !process.env[name]);
        if (compiler.options.mode === 'production' && missing.length > 0) {
          compilation.errors.push(new webpack.WebpackError(`Set ${missing.join(', ')} for production builds (the Orders API URL from the backend deploy)`));
        }
      });
    }
  };
}
