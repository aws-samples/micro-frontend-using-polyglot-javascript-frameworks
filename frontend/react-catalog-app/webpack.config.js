const HtmlWebpackPlugin = require('html-webpack-plugin');
const {container, DefinePlugin, WebpackError} = require('webpack');
const path = require('path');
const zlib = require('zlib');
const CompressionPlugin = require("compression-webpack-plugin");
const deps = require("./package.json").dependencies;

// Production builds must not silently fall back to localhost
const requireEnvInProduction = (names) => ({
    apply(compiler) {
        compiler.hooks.thisCompilation.tap('RequireEnvInProduction', (compilation) => {
            const missing = names.filter((name) => !process.env[name]);
            if (compiler.options.mode === 'production' && missing.length > 0) {
                compilation.errors.push(new WebpackError(`Set ${missing.join(', ')} for production builds (the Catalog API URL from the backend deploy)`));
            }
        });
    }
});

module.exports = (env, argv) => {
    const production = (argv.mode || 'production') === 'production';

    return {
        entry: './src/index',
        mode: production ? 'production' : 'development',
        devServer: {
            static: {
                directory: path.join(__dirname, 'build'),
            },
            // Loopback only; the default listens on every network interface
            host: '127.0.0.1',
            port: 8081,
            // The container page on :8080 loads this remote; the dev server refuses other origins by default
            allowedOrigins: ['http://localhost:8080', 'http://127.0.0.1:8080'],
            // Deep links such as /catalog/p-101 must load index.html when run standalone
            historyApiFallback: true
        },
        output: {
            publicPath: 'auto',
            path: path.resolve(__dirname, 'build'),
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
                    test: /\.(css|scss)$/,
                    use: ["style-loader", "css-loader"],
                },
                {
                    test: /\.(png|svg|jpg|jpeg|gif|ico)$/,
                    exclude: /node_modules/,
                    type: 'asset/resource'
                }
            ]
        },
        resolve: {
            extensions: ['.js', '.jsx', '.ts', '.tsx'],
        },
        plugins: [
            new container.ModuleFederationPlugin({
                name: 'reactCatalogApp',
                filename: 'remoteEntry.js',
                exposes: {
                    './CatalogApp': './src/components/CatalogApp',
                },
                shared: {
                    'react': {
                        singleton: true,
                        requiredVersion: deps["react"]
                    },
                    'react-dom': {
                        singleton: true,
                        requiredVersion: deps["react-dom"]
                    },
                    // The container's router: Catalog routes and links render inside it
                    'react-router': {
                        singleton: true,
                        requiredVersion: deps["react-router"]
                    }
                },
            }),
            new HtmlWebpackPlugin({
                template: './public/index.html',
                // Absolute script URLs so standalone deep links work; chunks still load from this app's origin
                publicPath: '/',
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
            new DefinePlugin({
                'process.env.CATALOG_API_URL': JSON.stringify(process.env.CATALOG_API || 'http://localhost:3001'),
            }),
            requireEnvInProduction(['CATALOG_API'])
        ],
    };
};