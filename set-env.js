const fs = require('fs');
const path = require('path');
const successColor = '\x1b[32m%s\x1b[0m';
const checkSign = '\u{2705}';

const onVercel = !!process.env.VERCEL;
if (!onVercel) {
    require('dotenv').config({ path: 'src/.env' });
}

function readEnv(key) {
    let value = String(process.env[key] || '').trim();
    if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
    ) {
        value = value.slice(1, -1).trim();
    }
    return value;
}

const required = [
    'SiteGateUrl',
    'RidersUrl',
    'RiderLocationsUrl',
    'RiderJobsUrl',
    'KitchenOrdersUrl'
];
const values = Object.fromEntries(required.map((key) => [key, readEnv(key)]));
const missing = required.filter((key) => !values[key]);
if (missing.length) {
    console.error(`Missing environment values: ${missing.join(', ')}`);
    process.exit(1);
}

console.log('Setting up environment file');
const envFile = `export const environment = {
    production: true,
    SiteGateUrl: ${JSON.stringify(values.SiteGateUrl)},
    RidersUrl: ${JSON.stringify(values.RidersUrl)},
    RiderLocationsUrl: ${JSON.stringify(values.RiderLocationsUrl)},
    RiderJobsUrl: ${JSON.stringify(values.RiderJobsUrl)},
    KitchenOrdersUrl: ${JSON.stringify(values.KitchenOrdersUrl)},
};
`;
const targetDir = path.join(__dirname, './src/environments');
const targetPath = path.join(targetDir, 'environment.ts');
fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(targetPath, envFile);
console.log(successColor, `${checkSign} Successfully generated ${targetPath}`);
