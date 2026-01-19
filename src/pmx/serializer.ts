import { BinaryWriter } from './writer.ts';
import type {
    PmxModel,
    PmxVertex,
    PmxFace,
    PmxTexture,
    PmxMaterial,
    PmxDeform,
    PmxGlobals,
} from './types.ts';
import { DeformType } from './types.ts';

export function serializePmx(model: PmxModel): Uint8Array {
    const writer = new BinaryWriter();

    writeHeader(writer, model);
    writeGlobals(writer, model.globals);

    writer.setEncoding(model.globals.encoding);

    writeModelInfo(writer, model);
    writeVertices(writer, model.vertices, model.globals);
    writeFaces(writer, model.faces, model.globals);
    writeTextures(writer, model.textures);
    writeMaterials(writer, model.materials, model.globals);

    writer.writeBytes(model.remainingData);

    return writer.getBuffer();
}

function writeHeader(writer: BinaryWriter, model: PmxModel): void {
    writer.writeChars(model.header.magic);
    writer.writeFloat32(model.header.version);
}

function writeGlobals(writer: BinaryWriter, globals: PmxGlobals): void {
    writer.writeUint8(8);
    writer.writeUint8(globals.encoding);
    writer.writeUint8(globals.additionalVec4Count);
    writer.writeUint8(globals.vertexIndexSize);
    writer.writeUint8(globals.textureIndexSize);
    writer.writeUint8(globals.materialIndexSize);
    writer.writeUint8(globals.boneIndexSize);
    writer.writeUint8(globals.morphIndexSize);
    writer.writeUint8(globals.rigidBodyIndexSize);
}

function writeModelInfo(writer: BinaryWriter, model: PmxModel): void {
    writer.writeText(model.modelInfo.nameLocal);
    writer.writeText(model.modelInfo.nameUniversal);
    writer.writeText(model.modelInfo.commentLocal);
    writer.writeText(model.modelInfo.commentUniversal);
}

function writeVertices(
    writer: BinaryWriter,
    vertices: PmxVertex[],
    globals: PmxGlobals
): void {
    writer.writeInt32(vertices.length);

    for (const vertex of vertices) {
        writeVertex(writer, vertex, globals);
    }
}

function writeVertex(
    writer: BinaryWriter,
    vertex: PmxVertex,
    globals: PmxGlobals
): void {
    writer.writeVec3(vertex.position);
    writer.writeVec3(vertex.normal);
    writer.writeVec2(vertex.uv);

    for (const vec4 of vertex.additionalVec4s) {
        writer.writeVec4(vec4);
    }

    writer.writeUint8(vertex.deform.type);
    writeDeform(writer, vertex.deform, globals.boneIndexSize);

    writer.writeFloat32(vertex.edgeScale);
}

function writeDeform(
    writer: BinaryWriter,
    deform: PmxDeform,
    boneIndexSize: number
): void {
    switch (deform.type) {
        case DeformType.BDEF1:
            writer.writeIndex(deform.boneIndex, boneIndexSize);
            break;

        case DeformType.BDEF2:
            writer.writeIndex(deform.boneIndex1, boneIndexSize);
            writer.writeIndex(deform.boneIndex2, boneIndexSize);
            writer.writeFloat32(deform.weight1);
            break;

        case DeformType.BDEF4:
            writer.writeIndex(deform.boneIndex1, boneIndexSize);
            writer.writeIndex(deform.boneIndex2, boneIndexSize);
            writer.writeIndex(deform.boneIndex3, boneIndexSize);
            writer.writeIndex(deform.boneIndex4, boneIndexSize);
            writer.writeFloat32(deform.weight1);
            writer.writeFloat32(deform.weight2);
            writer.writeFloat32(deform.weight3);
            writer.writeFloat32(deform.weight4);
            break;

        case DeformType.SDEF:
            writer.writeIndex(deform.boneIndex1, boneIndexSize);
            writer.writeIndex(deform.boneIndex2, boneIndexSize);
            writer.writeFloat32(deform.weight1);
            writer.writeVec3(deform.c);
            writer.writeVec3(deform.r0);
            writer.writeVec3(deform.r1);
            break;

        case DeformType.QDEF:
            writer.writeIndex(deform.boneIndex1, boneIndexSize);
            writer.writeIndex(deform.boneIndex2, boneIndexSize);
            writer.writeIndex(deform.boneIndex3, boneIndexSize);
            writer.writeIndex(deform.boneIndex4, boneIndexSize);
            writer.writeFloat32(deform.weight1);
            writer.writeFloat32(deform.weight2);
            writer.writeFloat32(deform.weight3);
            writer.writeFloat32(deform.weight4);
            break;
    }
}

function writeFaces(
    writer: BinaryWriter,
    faces: PmxFace[],
    globals: PmxGlobals
): void {
    writer.writeInt32(faces.length * 3);

    for (const face of faces) {
        writer.writeIndex(face.indices[0], globals.vertexIndexSize, true);
        writer.writeIndex(face.indices[1], globals.vertexIndexSize, true);
        writer.writeIndex(face.indices[2], globals.vertexIndexSize, true);
    }
}

function writeTextures(writer: BinaryWriter, textures: PmxTexture[]): void {
    writer.writeInt32(textures.length);

    for (const texture of textures) {
        writer.writeText(texture.path);
    }
}

function writeMaterials(
    writer: BinaryWriter,
    materials: PmxMaterial[],
    globals: PmxGlobals
): void {
    writer.writeInt32(materials.length);

    for (const material of materials) {
        writeMaterial(writer, material, globals);
    }
}

function writeMaterial(
    writer: BinaryWriter,
    material: PmxMaterial,
    globals: PmxGlobals
): void {
    writer.writeText(material.nameLocal);
    writer.writeText(material.nameUniversal);
    writer.writeVec4(material.diffuse);
    writer.writeVec3(material.specular);
    writer.writeFloat32(material.specularStrength);
    writer.writeVec3(material.ambient);
    writer.writeUint8(material.drawingFlags);
    writer.writeVec4(material.edgeColor);
    writer.writeFloat32(material.edgeScale);
    writer.writeIndex(material.textureIndex, globals.textureIndexSize);
    writer.writeIndex(material.environmentIndex, globals.textureIndexSize);
    writer.writeUint8(material.environmentBlendMode);
    writer.writeUint8(material.toonReference);

    if (material.toonReference === 0) {
        writer.writeIndex(material.toonValue, globals.textureIndexSize);
    } else {
        writer.writeInt8(material.toonValue);
    }

    writer.writeText(material.metadata);
    writer.writeInt32(material.surfaceCount);
}
