import type { PmxModel } from '../pmx/types.ts';
import type { AtlasDefinition, AtlasTexture } from '../atlas/types.ts';
import { buildTextureMap, normalizeTextureName } from '../atlas/loader.ts';

export interface UvRemapResult {
    remappedMaterials: number;
    skippedMaterials: number;
    transformedVertices: number;
}

export function remapUvCoordinates(
    model: PmxModel,
    atlas: AtlasDefinition,
    atlasTexturePath: string
): UvRemapResult {
    const textureMap = buildTextureMap(atlas);
    const result: UvRemapResult = {
        remappedMaterials: 0,
        skippedMaterials: 0,
        transformedVertices: 0,
    };

    const processedVertices = new Set<number>();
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

        const vertexIndices = collectVertexIndices(model, faceOffset, faceCount);

        for (const vertexIndex of vertexIndices) {
            if (!processedVertices.has(vertexIndex)) {
                transformVertexUv(model.vertices[vertexIndex], atlasEntry);
                processedVertices.add(vertexIndex);
                result.transformedVertices++;
            }
        }

        result.remappedMaterials++;
        faceOffset += faceCount;
    }

    updateTexturePathsToAtlas(model, textureMap, atlasTexturePath);

    return result;
}

function collectVertexIndices(
    model: PmxModel,
    faceOffset: number,
    faceCount: number
): Set<number> {
    const indices = new Set<number>();

    for (let i = 0; i < faceCount; i++) {
        const face = model.faces[faceOffset + i];
        indices.add(face.indices[0]);
        indices.add(face.indices[1]);
        indices.add(face.indices[2]);
    }

    return indices;
}

function transformVertexUv(
    vertex: { uv: [number, number] },
    atlasEntry: AtlasTexture
): void {
    const { offsetU, offsetV, scaleU, scaleV } = atlasEntry.uv;

    vertex.uv = [
        vertex.uv[0] * scaleU + offsetU,
        vertex.uv[1] * scaleV + offsetV,
    ];
}

function updateTexturePathsToAtlas(
    model: PmxModel,
    textureMap: Map<string, AtlasTexture>,
    atlasTexturePath: string
): void {
    const updatedIndices = new Set<number>();

    for (const material of model.materials) {
        if (material.textureIndex < 0 || material.textureIndex >= model.textures.length) {
            continue;
        }

        const texturePath = model.textures[material.textureIndex].path;
        const normalizedName = normalizeTextureName(texturePath);

        if (textureMap.has(normalizedName) && !updatedIndices.has(material.textureIndex)) {
            model.textures[material.textureIndex].path = atlasTexturePath;
            updatedIndices.add(material.textureIndex);
        }
    }
}
