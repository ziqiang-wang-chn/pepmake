/**
 * Utility to generate PBKDF2 password hashes for partner accounts.
 * Run this script with: node scripts/hash-passwords.js
 *
 * This generates the "salt:hash" format used by the new authentication system.
 * Copy the output into sql/seed.sql to replace the placeholder hashes.
 *
 * For existing D1 databases, use the partner_password_migration.sql script.
 */

const crypto = require('crypto');

function generateSalt(length = 32) {
    return crypto.randomBytes(length).toString('hex');
}

function hashPassword(password, salt) {
    return new Promise((resolve, reject) => {
        crypto.pbkdf2(password, salt, 100000, 32, 'sha256', (err, derivedKey) => {
            if (err) reject(err);
            resolve(derivedKey.toString('hex'));
        });
    });
}

async function createPasswordRecord(password) {
    const salt = generateSalt(32);
    const hash = await hashPassword(password, salt);
    return `${salt}:${hash}`;
}

async function main() {
    const accounts = [
        { email: 'sarah@pepmake.com', password: 'sarah123' },
        { email: 'carlos@pepmake.com', password: 'carlos123' },
        { email: 'oliver@pepmake.com', password: 'oliver123' },
    ];

    console.log('-- Generated PBKDF2 password hashes for seed.sql\n');

    for (const account of accounts) {
        const record = await createPasswordRecord(account.password);
        console.log(`-- ${account.email} (password: ${account.password})`);
        console.log(`-- UPDATE partners SET password_hash = '${record}' WHERE email = '${account.email}';`);
        console.log();
    }

    console.log('-- Copy the above UPDATE statements to migrate existing partners.');
    console.log('-- Or use the values after the colon as the hash in seed.sql.');
}

main().catch(console.error);
