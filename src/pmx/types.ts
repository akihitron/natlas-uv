export interface PmxHeader {
    magic: string;
    version: number;
}

export interface PmxGlobals {
    encoding: number;
    additionalVec4Count: number;
    vertexIndexSize: number;
    textureIndexSize: number;
    materialIndexSize: number;
    boneIndexSize: number;
    morphIndexSize: number;
    rigidBodyIndexSize: number;
}

export interface PmxModelInfo {
    nameLocal: string;
    nameUniversal: string;
    commentLocal: string;
    commentUniversal: string;
}

export const DeformType = {
    BDEF1: 0,
    BDEF2: 1,
    BDEF4: 2,
    SDEF: 3,
    QDEF: 4,
} as const;

export type DeformTypeValue = typeof DeformType[keyof typeof DeformType];

export interface DeformBDEF1 {
    type: typeof DeformType.BDEF1;
    boneIndex: number;
}

export interface DeformBDEF2 {
    type: typeof DeformType.BDEF2;
    boneIndex1: number;
    boneIndex2: number;
    weight1: number;
}

export interface DeformBDEF4 {
    type: typeof DeformType.BDEF4;
    boneIndex1: number;
    boneIndex2: number;
    boneIndex3: number;
    boneIndex4: number;
    weight1: number;
    weight2: number;
    weight3: number;
    weight4: number;
}

export interface DeformSDEF {
    type: typeof DeformType.SDEF;
    boneIndex1: number;
    boneIndex2: number;
    weight1: number;
    c: [number, number, number];
    r0: [number, number, number];
    r1: [number, number, number];
}

export interface DeformQDEF {
    type: typeof DeformType.QDEF;
    boneIndex1: number;
    boneIndex2: number;
    boneIndex3: number;
    boneIndex4: number;
    weight1: number;
    weight2: number;
    weight3: number;
    weight4: number;
}

export type PmxDeform =
    | DeformBDEF1
    | DeformBDEF2
    | DeformBDEF4
    | DeformSDEF
    | DeformQDEF;

export interface PmxVertex {
    position: [number, number, number];
    normal: [number, number, number];
    uv: [number, number];
    additionalVec4s: [number, number, number, number][];
    deform: PmxDeform;
    edgeScale: number;
}

export interface PmxFace {
    indices: [number, number, number];
}

export interface PmxTexture {
    path: string;
}

export interface PmxMaterial {
    nameLocal: string;
    nameUniversal: string;
    diffuse: [number, number, number, number];
    specular: [number, number, number];
    specularStrength: number;
    ambient: [number, number, number];
    drawingFlags: number;
    edgeColor: [number, number, number, number];
    edgeScale: number;
    textureIndex: number;
    environmentIndex: number;
    environmentBlendMode: number;
    toonReference: number;
    toonValue: number;
    metadata: string;
    surfaceCount: number;
}

export interface PmxModel {
    header: PmxHeader;
    globals: PmxGlobals;
    modelInfo: PmxModelInfo;
    vertices: PmxVertex[];
    faces: PmxFace[];
    textures: PmxTexture[];
    materials: PmxMaterial[];
    remainingData: Uint8Array;
}
