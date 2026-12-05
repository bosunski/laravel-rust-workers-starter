import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [command, ...args] = process.argv.slice(2);
const npm = process.env.npm_execpath;

if (!npm || (command !== 'build' && command !== 'dev')) {
    throw new Error('Use npm run build:worker or npm run dev:workers.');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const workers = fileURLToPath(new URL('./', import.meta.url));
const tools = join(workers, '.tools');
const env = { ...process.env, PATH: [join(tools, 'bin'), process.env.PATH ?? ''].join(delimiter) };
const workerBuildVersion = '0.9.0';

if (
    !existsSync(join(root, 'node_modules/vite-plus/package.json')) ||
    !existsSync(join(root, 'node_modules/laravel-workers-vite/package.json'))
) {
    run(process.execPath, [npm, 'ci'], root);
}

const workerBuild = spawnSync('worker-build', ['--version'], { cwd: workers, env, encoding: 'utf8' });
if (workerBuild.stdout?.trim() !== workerBuildVersion) {
    run(
        'cargo',
        ['install', 'worker-build', '--version', `=${workerBuildVersion}`, '--locked', '--root', tools],
        workers,
    );
}

run(process.execPath, [npm, 'run', 'build:workers'], root);
run('worker-build', ['--release', '--', '--locked'], workers);

if (command === 'dev') {
    const secrets = join(workers, '.dev.vars');
    try {
        writeFileSync(secrets, `APP_KEY=base64:${randomBytes(32).toString('base64')}\n`, { flag: 'wx', mode: 0o600 });
    } catch (error) {
        if (error?.code !== 'EEXIST') {
            throw error;
        }
    }

    run(
        process.execPath,
        [
            npm,
            'exec',
            '--yes',
            '--package=wrangler@4.170.0',
            '--',
            'wrangler',
            'dev',
            '--local',
            '--config',
            join(workers, 'wrangler.jsonc'),
            ...args,
        ],
        root,
    );
}

function run(program, argv, cwd) {
    const result = spawnSync(program, argv, { cwd, env, stdio: 'inherit' });
    if (result.error) {
        throw result.error;
    }
    if (result.status !== 0) {
        process.exit(result.status ?? 1);
    }
}
