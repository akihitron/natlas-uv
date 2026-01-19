import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseArgs } from './cli/args.ts';
import { parsePmx } from './pmx/parser.ts';
import { serializePmx } from './pmx/serializer.ts';
import { loadAtlasDefinition } from './atlas/loader.ts';
import { remapUvCoordinates } from './transform/uv-remap.ts';

function main(): void {
    const args = parseArgs(process.argv.slice(2));

    console.log('PMX Atlas UV Remapper');
    console.log('=====================');
    console.log(`Input PMX: ${args.pmxPath}`);
    console.log(`Atlas Texture: ${args.atlasTexturePath}`);
    console.log(`Atlas JSON: ${args.atlasJsonPath}`);
    console.log(`Output: ${args.outputPath}`);
    console.log('');

    console.log('Loading PMX file...');
    const pmxBuffer = fs.readFileSync(args.pmxPath);
    const model = parsePmx(pmxBuffer.buffer.slice(
        pmxBuffer.byteOffset,
        pmxBuffer.byteOffset + pmxBuffer.byteLength
    ));

    console.log(`  Model: ${model.modelInfo.nameLocal}`);
    console.log(`  Vertices: ${model.vertices.length}`);
    console.log(`  Faces: ${model.faces.length}`);
    console.log(`  Textures: ${model.textures.length}`);
    console.log(`  Materials: ${model.materials.length}`);
    console.log('');

    console.log('Loading atlas definition...');
    const atlas = loadAtlasDefinition(args.atlasJsonPath);
    console.log(`  Atlas size: ${atlas.atlasSize.width}x${atlas.atlasSize.height}`);
    console.log(`  Texture entries: ${atlas.textures.length}`);
    console.log('');

    const relativeAtlasPath = computeRelativeTexturePath(args.pmxPath, args.atlasTexturePath);
    console.log(`Relative atlas path for PMX: ${relativeAtlasPath}`);
    console.log('');

    console.log('Remapping UV coordinates...');
    const result = remapUvCoordinates(model, atlas, relativeAtlasPath);
    console.log(`  Remapped materials: ${result.remappedMaterials}`);
    console.log(`  Skipped materials: ${result.skippedMaterials}`);
    console.log(`  Transformed vertices: ${result.transformedVertices}`);
    console.log('');

    console.log('Serializing PMX file...');
    const outputBuffer = serializePmx(model);

    console.log('Writing output file...');
    fs.writeFileSync(args.outputPath, outputBuffer);
    console.log(`Output written to: ${args.outputPath}`);
    console.log(`Output size: ${outputBuffer.length} bytes`);
    console.log('');
    console.log('Done!');
}

function computeRelativeTexturePath(pmxPath: string, atlasTexturePath: string): string {
    const pmxDir = path.dirname(path.resolve(pmxPath));
    const atlasAbsPath = path.resolve(atlasTexturePath);
    const relativePath = path.relative(pmxDir, atlasAbsPath);
    return relativePath.replace(/\\/g, '/');
}

main();
