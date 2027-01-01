const fs = require('fs');
const path = require('path');
const successColor = '\x1b[32m%s\x1b[0m';
const checkSign = '\u{2705}';

const onVercel = !!process.env.VERCEL;
if (!onVercel) {
    require('dotenv').config({ path: 'src/.env' });
}

const required = [
    'SiteGateUrl',
    'RidersUrl',
    'RiderLocationsUrl',
    'RiderJobsUrl',
    'KitchenOrdersUrl'
];
const missing = required.filter((key) => !String(process.env[key] || '').trim());
if (missing.length) {
    console.error(`Missing environment values: ${missing.join(', ')}`);
    process.exit(1);
}

console.log('Setting up environment file');
const envFile = `export const environment = {
    production: true,
    SiteGateUrl: '${process.env['SiteGateUrl']}',
    RidersUrl: '${process.env['RidersUrl']}',
    RiderLocationsUrl: '${process.env['RiderLocationsUrl']}',
    RiderJobsUrl: '${process.env['RiderJobsUrl']}',
    KitchenOrdersUrl: '${process.env['KitchenOrdersUrl']}',
};
`;
const targetDir = path.join(__dirname, './src/environments');
const targetPath = path.join(targetDir, 'environment.ts');
fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(targetPath, envFile);
console.log(successColor, `${checkSign} Successfully generated ${targetPath}`);
