export interface AtlasSize {
    width: number;
    height: number;
}

export interface AtlasUvTransform {
    offsetU: number;
    offsetV: number;
    scaleU: number;
    scaleV: number;
}

export interface AtlasTexture {
    name: string;
    originalSize: {
        width: number;
        height: number;
    };
    position: {
        x: number;
        y: number;
    };
    size: {
        width: number;
        height: number;
    };
    uv: AtlasUvTransform;
}

export interface AtlasDefinition {
    atlasSize: AtlasSize;
    textures: AtlasTexture[];
}
