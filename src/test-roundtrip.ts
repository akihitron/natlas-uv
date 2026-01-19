import * as fs from 'node:fs';
import { parsePmx } from './pmx/parser.ts';
import { serializePmx } from './pmx/serializer.ts';

function main(): void {
    const inputPath = process.argv[2];
    if (!inputPath) {
        console.log('Usage: node --experimental-strip-types src/test-roundtrip.ts <pmx_file>');
        process.exit(1);
    }

    console.log(`Testing roundtrip for: ${inputPath}`);

    const inputBuffer = fs.readFileSync(inputPath);
    const inputArray = inputBuffer.buffer.slice(
        inputBuffer.byteOffset,
        inputBuffer.byteOffset + inputBuffer.byteLength
    );

    console.log('Parsing PMX...');
    const model = parsePmx(inputArray);

    console.log(`  Model: ${model.modelInfo.nameLocal}`);
    console.log(`  Vertices: ${model.vertices.length}`);
    console.log(`  Faces: ${model.faces.length}`);
    console.log(`  Textures: ${model.textures.length}`);
    console.log(`  Materials: ${model.materials.length}`);

    console.log('Serializing PMX...');
    const outputBuffer = serializePmx(model);

    console.log('Re-parsing serialized PMX...');
    const model2 = parsePmx(outputBuffer.buffer);

    console.log('Comparing models...');

    let errors = 0;

    if (model.vertices.length !== model2.vertices.length) {
        console.error(`Vertex count mismatch: ${model.vertices.length} vs ${model2.vertices.length}`);
        errors++;
    }

    if (model.faces.length !== model2.faces.length) {
        console.error(`Face count mismatch: ${model.faces.length} vs ${model2.faces.length}`);
        errors++;
    }

    if (model.textures.length !== model2.textures.length) {
        console.error(`Texture count mismatch: ${model.textures.length} vs ${model2.textures.length}`);
        errors++;
    }

    if (model.materials.length !== model2.materials.length) {
        console.error(`Material count mismatch: ${model.materials.length} vs ${model2.materials.length}`);
        errors++;
    }

    for (let i = 0; i < Math.min(5, model.vertices.length); i++) {
        const v1 = model.vertices[i];
        const v2 = model2.vertices[i];

        if (Math.abs(v1.position[0] - v2.position[0]) > 0.0001 ||
            Math.abs(v1.position[1] - v2.position[1]) > 0.0001 ||
            Math.abs(v1.position[2] - v2.position[2]) > 0.0001) {
            console.error(`Vertex ${i} position mismatch`);
            errors++;
        }

        if (Math.abs(v1.uv[0] - v2.uv[0]) > 0.0001 ||
            Math.abs(v1.uv[1] - v2.uv[1]) > 0.0001) {
            console.error(`Vertex ${i} UV mismatch: [${v1.uv}] vs [${v2.uv}]`);
            errors++;
        }
    }

    for (let i = 0; i < Math.min(5, model.materials.length); i++) {
        const m1 = model.materials[i];
        const m2 = model2.materials[i];

        if (m1.textureIndex !== m2.textureIndex) {
            console.error(`Material ${i} textureIndex mismatch: ${m1.textureIndex} vs ${m2.textureIndex}`);
            errors++;
        }

        if (m1.surfaceCount !== m2.surfaceCount) {
            console.error(`Material ${i} surfaceCount mismatch: ${m1.surfaceCount} vs ${m2.surfaceCount}`);
            errors++;
        }
    }

    if (errors === 0) {
        console.log('Roundtrip test PASSED!');
    } else {
        console.log(`Roundtrip test FAILED with ${errors} errors`);
        process.exit(1);
    }
}

main();
