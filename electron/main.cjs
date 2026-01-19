const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        minWidth: 600,
        minHeight: 500,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
        },
        title: 'PMX Atlas UV Remapper',
        backgroundColor: '#1e1e1e',
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));
    mainWindow.setMenuBarVisibility(false);
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

ipcMain.handle('process-pmx', async (event, args) => {
    const { pmxPath, atlasTexturePath, atlasJsonPath } = args;

    try {
        const pmxData = fs.readFileSync(pmxPath);
        const atlasJson = JSON.parse(fs.readFileSync(atlasJsonPath, 'utf-8'));

        const result = await processPmx(pmxData, atlasJson, pmxPath, atlasTexturePath);
        return { success: true, ...result };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('select-file', async (event, options) => {
    const properties = ['openFile'];
    if (options.multiple) {
        properties.push('multiSelections');
    }

    const result = await dialog.showOpenDialog(mainWindow, {
        properties,
        filters: options.filters || [],
    });

    if (result.canceled || result.filePaths.length === 0) {
        return null;
    }

    return options.multiple ? result.filePaths : result.filePaths[0];
});

async function processPmx(pmxBuffer, atlasJson, pmxPath, atlasTexturePath) {
    const model = parsePmx(pmxBuffer.buffer.slice(
        pmxBuffer.byteOffset,
        pmxBuffer.byteOffset + pmxBuffer.byteLength
    ));

    const pmxDir = path.dirname(path.resolve(pmxPath));
    const atlasAbsPath = path.resolve(atlasTexturePath);
    const relativeAtlasPath = path.relative(pmxDir, atlasAbsPath).replace(/\\/g, '/');

    const textureMap = buildTextureMap(atlasJson);
    const remapResult = remapUvCoordinates(model, textureMap, relativeAtlasPath);

    const outputBuffer = serializePmx(model);

    const pmxBaseName = path.basename(pmxPath, path.extname(pmxPath));
    const outputPath = path.join(path.dirname(pmxPath), `${pmxBaseName}_atlas.pmx`);

    fs.writeFileSync(outputPath, Buffer.from(outputBuffer));

    return {
        outputPath,
        modelName: model.modelInfo.nameLocal,
        vertexCount: model.vertices.length,
        faceCount: model.faces.length,
        textureCount: model.textures.length,
        materialCount: model.materials.length,
        remappedMaterials: remapResult.remappedMaterials,
        skippedMaterials: remapResult.skippedMaterials,
        transformedVertices: remapResult.transformedVertices,
        outputSize: outputBuffer.length,
    };
}

// PMX Parser (embedded for Electron)
function parsePmx(buffer) {
    const reader = new BinaryReader(buffer);

    const header = parseHeader(reader);
    const globals = parseGlobals(reader);
    reader.encoding = globals.encoding;

    const modelInfo = parseModelInfo(reader);
    const vertices = parseVertices(reader, globals);
    const faces = parseFaces(reader, globals);
    const textures = parseTextures(reader);
    const materials = parseMaterials(reader, globals);
    const remainingData = reader.getRemainingBytes();

    return { header, globals, modelInfo, vertices, faces, textures, materials, remainingData };
}

class BinaryReader {
    constructor(buffer) {
        this.view = new DataView(buffer);
        this.offset = 0;
        this.encoding = 0;
    }

    getRemainingBytes() {
        return new Uint8Array(this.view.buffer, this.offset);
    }

    readInt8() { const v = this.view.getInt8(this.offset); this.offset += 1; return v; }
    readUint8() { const v = this.view.getUint8(this.offset); this.offset += 1; return v; }
    readInt16() { const v = this.view.getInt16(this.offset, true); this.offset += 2; return v; }
    readUint16() { const v = this.view.getUint16(this.offset, true); this.offset += 2; return v; }
    readInt32() { const v = this.view.getInt32(this.offset, true); this.offset += 4; return v; }
    readUint32() { const v = this.view.getUint32(this.offset, true); this.offset += 4; return v; }
    readFloat32() { const v = this.view.getFloat32(this.offset, true); this.offset += 4; return v; }

    readBytes(length) {
        const bytes = new Uint8Array(this.view.buffer, this.offset, length);
        this.offset += length;
        return bytes;
    }

    readChars(length) {
        const bytes = this.readBytes(length);
        return String.fromCharCode(...bytes);
    }

    readIndex(size, unsigned = false) {
        switch (size) {
            case 1: return unsigned ? this.readUint8() : this.readInt8();
            case 2: return unsigned ? this.readUint16() : this.readInt16();
            case 4: return this.readInt32();
            default: throw new Error(`Invalid index size: ${size}`);
        }
    }

    readText() {
        const length = this.readInt32();
        if (length === 0) return '';
        const bytes = this.readBytes(length);
        if (this.encoding === 0) {
            const alignedBuffer = new ArrayBuffer(bytes.byteLength);
            new Uint8Array(alignedBuffer).set(bytes);
            const uint16Array = new Uint16Array(alignedBuffer);
            return String.fromCharCode(...uint16Array);
        }
        return new TextDecoder('utf-8').decode(bytes);
    }

    readVec2() { return [this.readFloat32(), this.readFloat32()]; }
    readVec3() { return [this.readFloat32(), this.readFloat32(), this.readFloat32()]; }
    readVec4() { return [this.readFloat32(), this.readFloat32(), this.readFloat32(), this.readFloat32()]; }
}

function parseHeader(reader) {
    const magic = reader.readChars(4);
    if (magic !== 'PMX ') throw new Error(`Invalid PMX magic: ${magic}`);
    const version = reader.readFloat32();
    if (version < 2.0 || version > 2.1) throw new Error(`Unsupported PMX version: ${version}`);
    return { magic, version };
}

function parseGlobals(reader) {
    const globalsCount = reader.readUint8();
    if (globalsCount !== 8) throw new Error(`Expected 8 globals, got ${globalsCount}`);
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

function parseModelInfo(reader) {
    return {
        nameLocal: reader.readText(),
        nameUniversal: reader.readText(),
        commentLocal: reader.readText(),
        commentUniversal: reader.readText(),
    };
}

function parseVertices(reader, globals) {
    const count = reader.readInt32();
    const vertices = [];
    for (let i = 0; i < count; i++) {
        const position = reader.readVec3();
        const normal = reader.readVec3();
        const uv = reader.readVec2();
        const additionalVec4s = [];
        for (let j = 0; j < globals.additionalVec4Count; j++) {
            additionalVec4s.push(reader.readVec4());
        }
        const deformType = reader.readUint8();
        const deform = parseDeform(reader, deformType, globals.boneIndexSize);
        const edgeScale = reader.readFloat32();
        vertices.push({ position, normal, uv, additionalVec4s, deform, edgeScale });
    }
    return vertices;
}

function parseDeform(reader, type, boneIndexSize) {
    switch (type) {
        case 0: return { type: 0, boneIndex: reader.readIndex(boneIndexSize) };
        case 1: return { type: 1, boneIndex1: reader.readIndex(boneIndexSize), boneIndex2: reader.readIndex(boneIndexSize), weight1: reader.readFloat32() };
        case 2: return { type: 2, boneIndex1: reader.readIndex(boneIndexSize), boneIndex2: reader.readIndex(boneIndexSize), boneIndex3: reader.readIndex(boneIndexSize), boneIndex4: reader.readIndex(boneIndexSize), weight1: reader.readFloat32(), weight2: reader.readFloat32(), weight3: reader.readFloat32(), weight4: reader.readFloat32() };
        case 3: return { type: 3, boneIndex1: reader.readIndex(boneIndexSize), boneIndex2: reader.readIndex(boneIndexSize), weight1: reader.readFloat32(), c: reader.readVec3(), r0: reader.readVec3(), r1: reader.readVec3() };
        case 4: return { type: 4, boneIndex1: reader.readIndex(boneIndexSize), boneIndex2: reader.readIndex(boneIndexSize), boneIndex3: reader.readIndex(boneIndexSize), boneIndex4: reader.readIndex(boneIndexSize), weight1: reader.readFloat32(), weight2: reader.readFloat32(), weight3: reader.readFloat32(), weight4: reader.readFloat32() };
        default: throw new Error(`Unknown deform type: ${type}`);
    }
}

function parseFaces(reader, globals) {
    const surfaceCount = reader.readInt32();
    const faceCount = surfaceCount / 3;
    const faces = [];
    for (let i = 0; i < faceCount; i++) {
        faces.push({ indices: [reader.readIndex(globals.vertexIndexSize, true), reader.readIndex(globals.vertexIndexSize, true), reader.readIndex(globals.vertexIndexSize, true)] });
    }
    return faces;
}

function parseTextures(reader) {
    const count = reader.readInt32();
    const textures = [];
    for (let i = 0; i < count; i++) {
        textures.push({ path: reader.readText() });
    }
    return textures;
}

function parseMaterials(reader, globals) {
    const count = reader.readInt32();
    const materials = [];
    for (let i = 0; i < count; i++) {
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
        const toonValue = toonReference === 0 ? reader.readIndex(globals.textureIndexSize) : reader.readInt8();
        const metadata = reader.readText();
        const surfaceCount = reader.readInt32();
        materials.push({ nameLocal, nameUniversal, diffuse, specular, specularStrength, ambient, drawingFlags, edgeColor, edgeScale, textureIndex, environmentIndex, environmentBlendMode, toonReference, toonValue, metadata, surfaceCount });
    }
    return materials;
}

// PMX Serializer
function serializePmx(model) {
    const writer = new BinaryWriter();
    writer.encoding = model.globals.encoding;

    writer.writeChars(model.header.magic);
    writer.writeFloat32(model.header.version);

    writer.writeUint8(8);
    writer.writeUint8(model.globals.encoding);
    writer.writeUint8(model.globals.additionalVec4Count);
    writer.writeUint8(model.globals.vertexIndexSize);
    writer.writeUint8(model.globals.textureIndexSize);
    writer.writeUint8(model.globals.materialIndexSize);
    writer.writeUint8(model.globals.boneIndexSize);
    writer.writeUint8(model.globals.morphIndexSize);
    writer.writeUint8(model.globals.rigidBodyIndexSize);

    writer.writeText(model.modelInfo.nameLocal);
    writer.writeText(model.modelInfo.nameUniversal);
    writer.writeText(model.modelInfo.commentLocal);
    writer.writeText(model.modelInfo.commentUniversal);

    writeVertices(writer, model.vertices, model.globals);
    writeFaces(writer, model.faces, model.globals);
    writeTextures(writer, model.textures);
    writeMaterials(writer, model.materials, model.globals);

    writer.writeBytes(model.remainingData);

    return writer.getBuffer();
}

class BinaryWriter {
    constructor() {
        this.chunks = [];
        this.encoding = 0;
    }

    getBuffer() {
        const totalLength = this.chunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of this.chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result;
    }

    writeInt8(value) { const b = new ArrayBuffer(1); new DataView(b).setInt8(0, value); this.chunks.push(new Uint8Array(b)); }
    writeUint8(value) { const b = new ArrayBuffer(1); new DataView(b).setUint8(0, value); this.chunks.push(new Uint8Array(b)); }
    writeInt16(value) { const b = new ArrayBuffer(2); new DataView(b).setInt16(0, value, true); this.chunks.push(new Uint8Array(b)); }
    writeUint16(value) { const b = new ArrayBuffer(2); new DataView(b).setUint16(0, value, true); this.chunks.push(new Uint8Array(b)); }
    writeInt32(value) { const b = new ArrayBuffer(4); new DataView(b).setInt32(0, value, true); this.chunks.push(new Uint8Array(b)); }
    writeUint32(value) { const b = new ArrayBuffer(4); new DataView(b).setUint32(0, value, true); this.chunks.push(new Uint8Array(b)); }
    writeFloat32(value) { const b = new ArrayBuffer(4); new DataView(b).setFloat32(0, value, true); this.chunks.push(new Uint8Array(b)); }
    writeBytes(bytes) { this.chunks.push(new Uint8Array(bytes)); }
    writeChars(str) { const bytes = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i); this.writeBytes(bytes); }

    writeIndex(value, size, unsigned = false) {
        switch (size) {
            case 1: unsigned ? this.writeUint8(value) : this.writeInt8(value); break;
            case 2: unsigned ? this.writeUint16(value) : this.writeInt16(value); break;
            case 4: this.writeInt32(value); break;
        }
    }

    writeText(str) {
        let bytes;
        if (this.encoding === 0) {
            bytes = new Uint8Array(str.length * 2);
            for (let i = 0; i < str.length; i++) {
                const code = str.charCodeAt(i);
                bytes[i * 2] = code & 0xff;
                bytes[i * 2 + 1] = (code >> 8) & 0xff;
            }
        } else {
            bytes = new TextEncoder().encode(str);
        }
        this.writeInt32(bytes.length);
        this.writeBytes(bytes);
    }

    writeVec2(vec) { this.writeFloat32(vec[0]); this.writeFloat32(vec[1]); }
    writeVec3(vec) { this.writeFloat32(vec[0]); this.writeFloat32(vec[1]); this.writeFloat32(vec[2]); }
    writeVec4(vec) { this.writeFloat32(vec[0]); this.writeFloat32(vec[1]); this.writeFloat32(vec[2]); this.writeFloat32(vec[3]); }
}

function writeVertices(writer, vertices, globals) {
    writer.writeInt32(vertices.length);
    for (const v of vertices) {
        writer.writeVec3(v.position);
        writer.writeVec3(v.normal);
        writer.writeVec2(v.uv);
        for (const vec4 of v.additionalVec4s) writer.writeVec4(vec4);
        writer.writeUint8(v.deform.type);
        writeDeform(writer, v.deform, globals.boneIndexSize);
        writer.writeFloat32(v.edgeScale);
    }
}

function writeDeform(writer, deform, boneIndexSize) {
    switch (deform.type) {
        case 0: writer.writeIndex(deform.boneIndex, boneIndexSize); break;
        case 1: writer.writeIndex(deform.boneIndex1, boneIndexSize); writer.writeIndex(deform.boneIndex2, boneIndexSize); writer.writeFloat32(deform.weight1); break;
        case 2: writer.writeIndex(deform.boneIndex1, boneIndexSize); writer.writeIndex(deform.boneIndex2, boneIndexSize); writer.writeIndex(deform.boneIndex3, boneIndexSize); writer.writeIndex(deform.boneIndex4, boneIndexSize); writer.writeFloat32(deform.weight1); writer.writeFloat32(deform.weight2); writer.writeFloat32(deform.weight3); writer.writeFloat32(deform.weight4); break;
        case 3: writer.writeIndex(deform.boneIndex1, boneIndexSize); writer.writeIndex(deform.boneIndex2, boneIndexSize); writer.writeFloat32(deform.weight1); writer.writeVec3(deform.c); writer.writeVec3(deform.r0); writer.writeVec3(deform.r1); break;
        case 4: writer.writeIndex(deform.boneIndex1, boneIndexSize); writer.writeIndex(deform.boneIndex2, boneIndexSize); writer.writeIndex(deform.boneIndex3, boneIndexSize); writer.writeIndex(deform.boneIndex4, boneIndexSize); writer.writeFloat32(deform.weight1); writer.writeFloat32(deform.weight2); writer.writeFloat32(deform.weight3); writer.writeFloat32(deform.weight4); break;
    }
}

function writeFaces(writer, faces, globals) {
    writer.writeInt32(faces.length * 3);
    for (const face of faces) {
        writer.writeIndex(face.indices[0], globals.vertexIndexSize, true);
        writer.writeIndex(face.indices[1], globals.vertexIndexSize, true);
        writer.writeIndex(face.indices[2], globals.vertexIndexSize, true);
    }
}

function writeTextures(writer, textures) {
    writer.writeInt32(textures.length);
    for (const texture of textures) writer.writeText(texture.path);
}

function writeMaterials(writer, materials, globals) {
    writer.writeInt32(materials.length);
    for (const m of materials) {
        writer.writeText(m.nameLocal);
        writer.writeText(m.nameUniversal);
        writer.writeVec4(m.diffuse);
        writer.writeVec3(m.specular);
        writer.writeFloat32(m.specularStrength);
        writer.writeVec3(m.ambient);
        writer.writeUint8(m.drawingFlags);
        writer.writeVec4(m.edgeColor);
        writer.writeFloat32(m.edgeScale);
        writer.writeIndex(m.textureIndex, globals.textureIndexSize);
        writer.writeIndex(m.environmentIndex, globals.textureIndexSize);
        writer.writeUint8(m.environmentBlendMode);
        writer.writeUint8(m.toonReference);
        if (m.toonReference === 0) writer.writeIndex(m.toonValue, globals.textureIndexSize);
        else writer.writeInt8(m.toonValue);
        writer.writeText(m.metadata);
        writer.writeInt32(m.surfaceCount);
    }
}

// Atlas utilities
function buildTextureMap(atlas) {
    const map = new Map();
    for (const texture of atlas.textures) {
        const normalizedName = normalizeTextureName(texture.name);
        map.set(normalizedName, texture);
    }
    return map;
}

function normalizeTextureName(name) {
    const baseName = name.split(/[/\\]/).pop() || name;
    return baseName.toLowerCase();
}

function remapUvCoordinates(model, textureMap, atlasTexturePath) {
    const result = { remappedMaterials: 0, skippedMaterials: 0, transformedVertices: 0 };
    const processedVertices = new Set();
    let faceOffset = 0;

    for (const material of model.materials) {
        const faceCount = material.surfaceCount / 3;

        if (material.textureIndex < 0 || material.textureIndex >= model.textures.length) {
            faceOffset += faceCount;
            result.skippedMaterials++;
            continue;
        }

        const texturePath = model.textures[material.textureIndex].path;
        const normalizedName = normalizeTextureName(texturePath);
        const atlasEntry = textureMap.get(normalizedName);

        if (!atlasEntry) {
            faceOffset += faceCount;
            result.skippedMaterials++;
            continue;
        }

        for (let i = 0; i < faceCount; i++) {
            const face = model.faces[faceOffset + i];
            for (const vertexIndex of face.indices) {
                if (!processedVertices.has(vertexIndex)) {
                    const vertex = model.vertices[vertexIndex];
                    vertex.uv = [
                        vertex.uv[0] * atlasEntry.uv.scaleU + atlasEntry.uv.offsetU,
                        vertex.uv[1] * atlasEntry.uv.scaleV + atlasEntry.uv.offsetV,
                    ];
                    processedVertices.add(vertexIndex);
                    result.transformedVertices++;
                }
            }
        }

        result.remappedMaterials++;
        faceOffset += faceCount;
    }

    const updatedIndices = new Set();
    for (const material of model.materials) {
        if (material.textureIndex < 0 || material.textureIndex >= model.textures.length) continue;
        const texturePath = model.textures[material.textureIndex].path;
        const normalizedName = normalizeTextureName(texturePath);
        if (textureMap.has(normalizedName) && !updatedIndices.has(material.textureIndex)) {
            model.textures[material.textureIndex].path = atlasTexturePath;
            updatedIndices.add(material.textureIndex);
        }
    }

    return result;
}
