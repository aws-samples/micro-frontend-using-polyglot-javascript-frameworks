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
                compilation.errors.push(new WebpackError(`Set ${missing.join(', ')} for production builds (e.g. CHARTS_BACKEND_API=http://localhost:3000 for a local build)`));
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
            port: 8081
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
                name: 'reactChartsDataApp',
                filename: 'remoteEntry.js',
                exposes: {
                    './ChartData': './src/components/ChartData',
                },
                shared: {
                    'react': {
                        singleton: true,
                        requiredVersion: deps["react"]
                    },
                    'react-dom': {
                        singleton: true,
                        requiredVersion: deps["react-dom"]
                    }
                },
            }),
            new HtmlWebpackPlugin({
                template: './public/index.html',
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
                'process.env.CHARTS_BACKEND_API_URL': JSON.stringify(process.env.CHARTS_BACKEND_API || 'http://localhost:3000'),
            }),
            requireEnvInProduction(['CHARTS_BACKEND_API'])
        ],
    };
};