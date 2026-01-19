import * as path from 'node:path';

export interface CliArgs {
    pmxPath: string;
    atlasTexturePath: string;
    atlasJsonPath: string;
    outputPath: string;
}

export function parseArgs(args: string[]): CliArgs {
    if (args.length < 3) {
        printUsage();
        process.exit(1);
    }

    const pmxPath = args[0];
    const atlasTexturePath = args[1];
    const atlasJsonPath = args[2];

    const pmxDir = path.dirname(pmxPath);
    const pmxBaseName = path.basename(pmxPath, path.extname(pmxPath));
    const outputPath = path.join(pmxDir, `${pmxBaseName}_atlas.pmx`);

    return {
        pmxPath,
        atlasTexturePath,
        atlasJsonPath,
        outputPath,
    };
}

function printUsage(): void {
    console.log('PMX Atlas UV Remapper');
    console.log('');
    console.log('Usage:');
    console.log('  node --experimental-strip-types src/main.ts <original.pmx> <atlas_texture.png> <uv.json>');
    console.log('');
    console.log('Arguments:');
    console.log('  <original.pmx>      Path to the original PMX file');
    console.log('  <atlas_texture.png> Path to the atlas texture file');
    console.log('  <uv.json>           Path to the atlas UV definition JSON file');
    console.log('');
    console.log('Output:');
    console.log('  Creates <original>_atlas.pmx in the same directory as the input file');
}
