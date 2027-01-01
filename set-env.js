const fs = require('fs');
const path = require('path');
const successColor = '\x1b[32m%s\x1b[0m';
const checkSign = '\u{2705}';
require('dotenv').config({ path: 'src/.env' });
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
const targetPath = path.join(__dirname, './src/environments/environment.ts');
fs.writeFile(targetPath, envFile, (err) => {
    if (err) {
        console.error(err);
        throw err;
    } else {
        console.log(successColor, `${checkSign} Successfully generated ${targetPath}`);
    }
});
