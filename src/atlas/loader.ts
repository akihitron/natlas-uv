import * as fs from 'node:fs';
import type { AtlasDefinition, AtlasTexture } from './types.ts';

export function loadAtlasDefinition(filePath: string): AtlasDefinition {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content) as AtlasDefinition;

    validateAtlasDefinition(data);

    return data;
}

function validateAtlasDefinition(data: unknown): asserts data is AtlasDefinition {
    if (typeof data !== 'object' || data === null) {
        throw new Error('Atlas definition must be an object');
    }

    const obj = data as Record<string, unknown>;

    if (!obj.atlasSize || typeof obj.atlasSize !== 'object') {
        throw new Error('Atlas definition must have atlasSize');
    }

    const atlasSize = obj.atlasSize as Record<string, unknown>;
    if (typeof atlasSize.width !== 'number' || typeof atlasSize.height !== 'number') {
        throw new Error('atlasSize must have width and height numbers');
    }

    if (!Array.isArray(obj.textures)) {
        throw new Error('Atlas definition must have textures array');
    }

    for (const texture of obj.textures) {
        validateAtlasTexture(texture);
    }
}

function validateAtlasTexture(data: unknown): asserts data is AtlasTexture {
    if (typeof data !== 'object' || data === null) {
        throw new Error('Atlas texture must be an object');
    }

    const obj = data as Record<string, unknown>;

    if (typeof obj.name !== 'string') {
        throw new Error('Atlas texture must have name string');
    }

    if (!obj.uv || typeof obj.uv !== 'object') {
        throw new Error('Atlas texture must have uv object');
    }

    const uv = obj.uv as Record<string, unknown>;
    if (
        typeof uv.offsetU !== 'number' ||
        typeof uv.offsetV !== 'number' ||
        typeof uv.scaleU !== 'number' ||
        typeof uv.scaleV !== 'number'
    ) {
        throw new Error('uv must have offsetU, offsetV, scaleU, scaleV numbers');
    }
}

export function buildTextureMap(atlas: AtlasDefinition): Map<string, AtlasTexture> {
    const map = new Map<string, AtlasTexture>();

    for (const texture of atlas.textures) {
        const normalizedName = normalizeTextureName(texture.name);
        map.set(normalizedName, texture);
    }

    return map;
}

export function normalizeTextureName(name: string): string {
    const baseName = name.split(/[/\\]/).pop() || name;
    return baseName.toLowerCase();
}
