/**
 * Utility to generate PBKDF2 password hashes for partner accounts.
 * Run with: node scripts/hash-passwords.cjs
 */
import crypto from 'crypto';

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

    console.log('-- Generated PBKDF2 password hashes for D1 migration\n');

    for (const account of accounts) {
        const record = await createPasswordRecord(account.password);
        console.log(`-- ${account.email} (password: ${account.password})`);
        console.log(`UPDATE partners SET password_hash = '${record}' WHERE email = '${account.email}';`);
        console.log();
    }
}

main().catch(console.error);
