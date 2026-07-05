import { mkdir, copyFile, readdir, stat, rm } from 'fs/promises';
import { join, extname } from 'path';

const srcDir = '.';
const distDir = 'dist';

const exclude = ['node_modules', '.git', 'dist', '.wrangler', '.gitignore', 'README.md', '.env.example', 'scripts', 'generate-key.py', 'generate-ssh.bat', 'server.cjs', 'static-server.mjs', 'package.json', 'package-lock.json', 'vercel.json', 'wrangler.toml'];

async function copyFiles(src, dest) {
    await mkdir(dest, { recursive: true });
    const entries = await readdir(src, { withFileTypes: true });
    
    for (const entry of entries) {
        if (exclude.includes(entry.name)) continue;
        
        const srcPath = join(src, entry.name);
        const destPath = join(dest, entry.name);
        
        if (entry.isDirectory()) {
            await copyFiles(srcPath, destPath);
        } else {
            await copyFile(srcPath, destPath);
        }
    }
}

async function main() {
    console.log('Cleaning dist directory...');
    try {
        await rm(distDir, { recursive: true, force: true });
    } catch (err) {
    }
    
    console.log('Building static site...');
    await copyFiles(srcDir, distDir);
    console.log('Build complete!');
}

main().catch(err => {
    console.error('Build failed:', err);
    process.exit(1);
});