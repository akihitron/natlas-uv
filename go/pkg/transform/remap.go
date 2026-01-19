package transform

import (
	"github.com/johndoe/natlas-uv/pkg/atlas"
	"github.com/johndoe/natlas-uv/pkg/pmx"
)

type RemapResult struct {
	RemappedMaterials   int
	SkippedMaterials    int
	TransformedVertices int
}

func RemapUVCoordinates(model *pmx.Model, atlasDef *atlas.Definition, atlasTexturePath string) RemapResult {
	textureMap := atlas.BuildTextureMap(atlasDef)
	result := RemapResult{}

	processedVertices := make(map[uint32]bool)
	faceOffset := 0

	for i := range model.Materials {
		material := &model.Materials[i]
		faceCount := int(material.SurfaceCount) / 3

		if material.TextureIndex < 0 || int(material.TextureIndex) >= len(model.Textures) {
			faceOffset += faceCount
			result.SkippedMaterials++
			continue
		}

		texturePath := model.Textures[material.TextureIndex].Path
		normalizedName := atlas.NormalizeTextureName(texturePath)
		atlasEntry, found := textureMap[normalizedName]

		if !found {
			faceOffset += faceCount
			result.SkippedMaterials++
			continue
		}

		vertexIndices := collectVertexIndices(model, faceOffset, faceCount)

		for vertexIndex := range vertexIndices {
			if !processedVertices[vertexIndex] {
				transformVertexUV(&model.Vertices[vertexIndex], atlasEntry)
				processedVertices[vertexIndex] = true
				result.TransformedVertices++
			}
		}

		result.RemappedMaterials++
		faceOffset += faceCount
	}

	updateTexturePathsToAtlas(model, textureMap, atlasTexturePath)

	return result
}

func collectVertexIndices(model *pmx.Model, faceOffset, faceCount int) map[uint32]bool {
	indices := make(map[uint32]bool)

	for i := 0; i < faceCount; i++ {
		face := &model.Faces[faceOffset+i]
		indices[face.Indices[0]] = true
		indices[face.Indices[1]] = true
		indices[face.Indices[2]] = true
	}

	return indices
}

func transformVertexUV(vertex *pmx.Vertex, atlasEntry *atlas.Texture) {
	vertex.UV[0] = vertex.UV[0]*atlasEntry.UV.ScaleU + atlasEntry.UV.OffsetU
	vertex.UV[1] = vertex.UV[1]*atlasEntry.UV.ScaleV + atlasEntry.UV.OffsetV
}

func updateTexturePathsToAtlas(model *pmx.Model, textureMap map[string]*atlas.Texture, atlasTexturePath string) {
	updatedIndices := make(map[int32]bool)

	for i := range model.Materials {
		material := &model.Materials[i]
		if material.TextureIndex < 0 || int(material.TextureIndex) >= len(model.Textures) {
			continue
		}

		texturePath := model.Textures[material.TextureIndex].Path
		normalizedName := atlas.NormalizeTextureName(texturePath)

		if _, found := textureMap[normalizedName]; found && !updatedIndices[material.TextureIndex] {
			model.Textures[material.TextureIndex].Path = atlasTexturePath
			updatedIndices[material.TextureIndex] = true
		}
	}
}
