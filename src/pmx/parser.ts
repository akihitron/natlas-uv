import { BinaryReader } from './reader.ts';
import type {
    PmxModel,
    PmxHeader,
    PmxGlobals,
    PmxModelInfo,
    PmxVertex,
    PmxFace,
    PmxTexture,
    PmxMaterial,
    PmxDeform,
} from './types.ts';
import { DeformType } from './types.ts';

export function parsePmx(buffer: ArrayBuffer): PmxModel {
    const reader = new BinaryReader(buffer);

    const header = parseHeader(reader);
    const globals = parseGlobals(reader);

    reader.setEncoding(globals.encoding);

    const modelInfo = parseModelInfo(reader);
    const vertices = parseVertices(reader, globals);
    const faces = parseFaces(reader, globals);
    const textures = parseTextures(reader);
    const materials = parseMaterials(reader, globals);

    const remainingData = reader.getRemainingBytes();

    return {
        header,
        globals,
        modelInfo,
        vertices,
        faces,
        textures,
        materials,
        remainingData,
    };
}

function parseHeader(reader: BinaryReader): PmxHeader {
    const magic = reader.readChars(4);

    if (magic !== 'PMX ') {
        throw new Error(`Invalid PMX magic: ${magic}`);
    }

    const version = reader.readFloat32();

    if (version < 2.0 || version > 2.1) {
        throw new Error(`Unsupported PMX version: ${version}`);
    }

    return { magic, version };
}

function parseGlobals(reader: BinaryReader): PmxGlobals {
    const globalsCount = reader.readUint8();

    if (globalsCount !== 8) {
        throw new Error(`Expected 8 globals, got ${globalsCount}`);
    }

    return {
        encoding: reader.readUint8(),
        additionalVec4Count: reader.readUint8(),
        vertexIndexSize: reader.readUint8(),
        textureIndexSize: reader.readUint8(),
        materialIndexSize: reader.readUint8(),
        boneIndexSize: reader.readUint8(),
        morphIndexSize: reader.readUint8(),
        rigidBodyIndexSize: reader.readUint8(),
    };
}

function parseModelInfo(reader: BinaryReader): PmxModelInfo {
    return {
        nameLocal: reader.readText(),
        nameUniversal: reader.readText(),
        commentLocal: reader.readText(),
        commentUniversal: reader.readText(),
    };
}

function parseVertices(reader: BinaryReader, globals: PmxGlobals): PmxVertex[] {
    const count = reader.readInt32();
    const vertices: PmxVertex[] = [];

    for (let i = 0; i < count; i++) {
        vertices.push(parseVertex(reader, globals));
    }

    return vertices;
}

function parseVertex(reader: BinaryReader, globals: PmxGlobals): PmxVertex {
    const position = reader.readVec3();
    const normal = reader.readVec3();
    const uv = reader.readVec2();

    const additionalVec4s: [number, number, number, number][] = [];
    for (let i = 0; i < globals.additionalVec4Count; i++) {
        additionalVec4s.push(reader.readVec4());
    }

    const deformType = reader.readUint8();
    const deform = parseDeform(reader, deformType, globals.boneIndexSize);

    const edgeScale = reader.readFloat32();

    return {
        position,
        normal,
        uv,
        additionalVec4s,
        deform,
        edgeScale,
    };
}

function parseDeform(
    reader: BinaryReader,
    type: number,
    boneIndexSize: number
): PmxDeform {
    switch (type) {
        case DeformType.BDEF1: {
            const boneIndex = reader.readIndex(boneIndexSize);
            return { type: DeformType.BDEF1, boneIndex };
        }

        case DeformType.BDEF2: {
            const boneIndex1 = reader.readIndex(boneIndexSize);
            const boneIndex2 = reader.readIndex(boneIndexSize);
            const weight1 = reader.readFloat32();
            return { type: DeformType.BDEF2, boneIndex1, boneIndex2, weight1 };
        }

        case DeformType.BDEF4: {
            const boneIndex1 = reader.readIndex(boneIndexSize);
            const boneIndex2 = reader.readIndex(boneIndexSize);
            const boneIndex3 = reader.readIndex(boneIndexSize);
            const boneIndex4 = reader.readIndex(boneIndexSize);
            const weight1 = reader.readFloat32();
            const weight2 = reader.readFloat32();
            const weight3 = reader.readFloat32();
            const weight4 = reader.readFloat32();
            return {
                type: DeformType.BDEF4,
                boneIndex1,
                boneIndex2,
                boneIndex3,
                boneIndex4,
                weight1,
                weight2,
                weight3,
                weight4,
            };
        }

        case DeformType.SDEF: {
            const boneIndex1 = reader.readIndex(boneIndexSize);
            const boneIndex2 = reader.readIndex(boneIndexSize);
            const weight1 = reader.readFloat32();
            const c = reader.readVec3();
            const r0 = reader.readVec3();
            const r1 = reader.readVec3();
            return {
                type: DeformType.SDEF,
                boneIndex1,
                boneIndex2,
                weight1,
                c,
                r0,
                r1,
            };
        }

        case DeformType.QDEF: {
            const boneIndex1 = reader.readIndex(boneIndexSize);
            const boneIndex2 = reader.readIndex(boneIndexSize);
            const boneIndex3 = reader.readIndex(boneIndexSize);
            const boneIndex4 = reader.readIndex(boneIndexSize);
            const weight1 = reader.readFloat32();
            const weight2 = reader.readFloat32();
            const weight3 = reader.readFloat32();
            const weight4 = reader.readFloat32();
            return {
                type: DeformType.QDEF,
                boneIndex1,
                boneIndex2,
                boneIndex3,
                boneIndex4,
                weight1,
                weight2,
                weight3,
                weight4,
            };
        }

        default:
            throw new Error(`Unknown deform type: ${type}`);
    }
}

function parseFaces(reader: BinaryReader, globals: PmxGlobals): PmxFace[] {
    const surfaceCount = reader.readInt32();
    const faceCount = surfaceCount / 3;
    const faces: PmxFace[] = [];

    for (let i = 0; i < faceCount; i++) {
        const indices: [number, number, number] = [
            reader.readIndex(globals.vertexIndexSize, true),
            reader.readIndex(globals.vertexIndexSize, true),
            reader.readIndex(globals.vertexIndexSize, true),
        ];
        faces.push({ indices });
    }

    return faces;
}

function parseTextures(reader: BinaryReader): PmxTexture[] {
    const count = reader.readInt32();
    const textures: PmxTexture[] = [];

    for (let i = 0; i < count; i++) {
        const path = reader.readText();
        textures.push({ path });
    }

    return textures;
}

function parseMaterials(
    reader: BinaryReader,
    globals: PmxGlobals
): PmxMaterial[] {
    const count = reader.readInt32();
    const materials: PmxMaterial[] = [];

    for (let i = 0; i < count; i++) {
        materials.push(parseMaterial(reader, globals));
    }

    return materials;
}

function parseMaterial(reader: BinaryReader, globals: PmxGlobals): PmxMaterial {
    const nameLocal = reader.readText();
    const nameUniversal = reader.readText();
    const diffuse = reader.readVec4();
    const specular = reader.readVec3();
    const specularStrength = reader.readFloat32();
    const ambient = reader.readVec3();
    const drawingFlags = reader.readUint8();
    const edgeColor = reader.readVec4();
    const edgeScale = reader.readFloat32();
    const textureIndex = reader.readIndex(globals.textureIndexSize);
    const environmentIndex = reader.readIndex(globals.textureIndexSize);
    const environmentBlendMode = reader.readUint8();
    const toonReference = reader.readUint8();

    let toonValue: number;
    if (toonReference === 0) {
        toonValue = reader.readIndex(globals.textureIndexSize);
    } else if (toonReference === 1) {
        toonValue = reader.readInt8();
    } else {
        throw new Error(`Unknown toon reference: ${toonReference}`);
    }

    const metadata = reader.readText();
    const surfaceCount = reader.readInt32();

    return {
        nameLocal,
        nameUniversal,
        diffuse,
        specular,
        specularStrength,
        ambient,
        drawingFlags,
        edgeColor,
        edgeScale,
        textureIndex,
        environmentIndex,
        environmentBlendMode,
        toonReference,
        toonValue,
        metadata,
        surfaceCount,
    };
}
