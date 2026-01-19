package pmx

import (
	"fmt"
)

func Parse(data []byte) (*Model, error) {
	reader := NewBinaryReader(data)

	header, err := parseHeader(reader)
	if err != nil {
		return nil, err
	}

	globals, err := parseGlobals(reader)
	if err != nil {
		return nil, err
	}

	reader.SetEncoding(globals.Encoding)

	modelInfo := parseModelInfo(reader)
	vertices := parseVertices(reader, globals)
	faces := parseFaces(reader, globals)
	textures := parseTextures(reader)
	materials := parseMaterials(reader, globals)
	remainingData := reader.RemainingBytes()

	return &Model{
		Header:        *header,
		Globals:       *globals,
		ModelInfo:     *modelInfo,
		Vertices:      vertices,
		Faces:         faces,
		Textures:      textures,
		Materials:     materials,
		RemainingData: remainingData,
	}, nil
}

func parseHeader(reader *BinaryReader) (*Header, error) {
	magic := reader.ReadChars(4)

	if magic != "PMX " {
		return nil, fmt.Errorf("invalid PMX magic: %s", magic)
	}

	version := reader.ReadFloat32()

	if version < 2.0 || version > 2.1 {
		return nil, fmt.Errorf("unsupported PMX version: %f", version)
	}

	return &Header{
		Magic:   magic,
		Version: version,
	}, nil
}

func parseGlobals(reader *BinaryReader) (*Globals, error) {
	globalsCount := reader.ReadUint8()

	if globalsCount != 8 {
		return nil, fmt.Errorf("expected 8 globals, got %d", globalsCount)
	}

	return &Globals{
		Encoding:           reader.ReadUint8(),
		AdditionalVec4Count: reader.ReadUint8(),
		VertexIndexSize:    reader.ReadUint8(),
		TextureIndexSize:   reader.ReadUint8(),
		MaterialIndexSize:  reader.ReadUint8(),
		BoneIndexSize:      reader.ReadUint8(),
		MorphIndexSize:     reader.ReadUint8(),
		RigidBodyIndexSize: reader.ReadUint8(),
	}, nil
}

func parseModelInfo(reader *BinaryReader) *ModelInfo {
	return &ModelInfo{
		NameLocal:        reader.ReadText(),
		NameUniversal:    reader.ReadText(),
		CommentLocal:     reader.ReadText(),
		CommentUniversal: reader.ReadText(),
	}
}

func parseVertices(reader *BinaryReader, globals *Globals) []Vertex {
	count := reader.ReadInt32()
	vertices := make([]Vertex, count)

	for i := int32(0); i < count; i++ {
		vertices[i] = parseVertex(reader, globals)
	}

	return vertices
}

func parseVertex(reader *BinaryReader, globals *Globals) Vertex {
	position := reader.ReadVec3()
	normal := reader.ReadVec3()
	uv := reader.ReadVec2()

	additionalVec4s := make([][4]float32, globals.AdditionalVec4Count)
	for i := byte(0); i < globals.AdditionalVec4Count; i++ {
		additionalVec4s[i] = reader.ReadVec4()
	}

	deformType := DeformType(reader.ReadUint8())
	deform := parseDeform(reader, deformType, globals.BoneIndexSize)

	edgeScale := reader.ReadFloat32()

	return Vertex{
		Position:       position,
		Normal:         normal,
		UV:             uv,
		AdditionalVec4s: additionalVec4s,
		Deform:         deform,
		EdgeScale:      edgeScale,
	}
}

func parseDeform(reader *BinaryReader, deformType DeformType, boneIndexSize byte) Deform {
	switch deformType {
	case DeformBDEF1:
		return BDEF1{
			BoneIndex: reader.ReadIndex(boneIndexSize, false),
		}

	case DeformBDEF2:
		return BDEF2{
			BoneIndex1: reader.ReadIndex(boneIndexSize, false),
			BoneIndex2: reader.ReadIndex(boneIndexSize, false),
			Weight1:    reader.ReadFloat32(),
		}

	case DeformBDEF4:
		return BDEF4{
			BoneIndex1: reader.ReadIndex(boneIndexSize, false),
			BoneIndex2: reader.ReadIndex(boneIndexSize, false),
			BoneIndex3: reader.ReadIndex(boneIndexSize, false),
			BoneIndex4: reader.ReadIndex(boneIndexSize, false),
			Weight1:    reader.ReadFloat32(),
			Weight2:    reader.ReadFloat32(),
			Weight3:    reader.ReadFloat32(),
			Weight4:    reader.ReadFloat32(),
		}

	case DeformSDEF:
		return SDEF{
			BoneIndex1: reader.ReadIndex(boneIndexSize, false),
			BoneIndex2: reader.ReadIndex(boneIndexSize, false),
			Weight1:    reader.ReadFloat32(),
			C:          reader.ReadVec3(),
			R0:         reader.ReadVec3(),
			R1:         reader.ReadVec3(),
		}

	case DeformQDEF:
		return QDEF{
			BoneIndex1: reader.ReadIndex(boneIndexSize, false),
			BoneIndex2: reader.ReadIndex(boneIndexSize, false),
			BoneIndex3: reader.ReadIndex(boneIndexSize, false),
			BoneIndex4: reader.ReadIndex(boneIndexSize, false),
			Weight1:    reader.ReadFloat32(),
			Weight2:    reader.ReadFloat32(),
			Weight3:    reader.ReadFloat32(),
			Weight4:    reader.ReadFloat32(),
		}

	default:
		panic(fmt.Sprintf("unknown deform type: %d", deformType))
	}
}

func parseFaces(reader *BinaryReader, globals *Globals) []Face {
	surfaceCount := reader.ReadInt32()
	faceCount := surfaceCount / 3
	faces := make([]Face, faceCount)

	for i := int32(0); i < faceCount; i++ {
		faces[i] = Face{
			Indices: [3]uint32{
				uint32(reader.ReadIndex(globals.VertexIndexSize, true)),
				uint32(reader.ReadIndex(globals.VertexIndexSize, true)),
				uint32(reader.ReadIndex(globals.VertexIndexSize, true)),
			},
		}
	}

	return faces
}

func parseTextures(reader *BinaryReader) []Texture {
	count := reader.ReadInt32()
	textures := make([]Texture, count)

	for i := int32(0); i < count; i++ {
		textures[i] = Texture{
			Path: reader.ReadText(),
		}
	}

	return textures
}

func parseMaterials(reader *BinaryReader, globals *Globals) []Material {
	count := reader.ReadInt32()
	materials := make([]Material, count)

	for i := int32(0); i < count; i++ {
		materials[i] = parseMaterial(reader, globals)
	}

	return materials
}

func parseMaterial(reader *BinaryReader, globals *Globals) Material {
	nameLocal := reader.ReadText()
	nameUniversal := reader.ReadText()
	diffuse := reader.ReadVec4()
	specular := reader.ReadVec3()
	specularStrength := reader.ReadFloat32()
	ambient := reader.ReadVec3()
	drawingFlags := reader.ReadUint8()
	edgeColor := reader.ReadVec4()
	edgeScale := reader.ReadFloat32()
	textureIndex := reader.ReadIndex(globals.TextureIndexSize, false)
	environmentIndex := reader.ReadIndex(globals.TextureIndexSize, false)
	environmentBlendMode := reader.ReadUint8()
	toonReference := reader.ReadUint8()

	var toonValue int32
	if toonReference == 0 {
		toonValue = reader.ReadIndex(globals.TextureIndexSize, false)
	} else if toonReference == 1 {
		toonValue = int32(reader.ReadInt8())
	} else {
		panic(fmt.Sprintf("unknown toon reference: %d", toonReference))
	}

	metadata := reader.ReadText()
	surfaceCount := reader.ReadInt32()

	return Material{
		NameLocal:            nameLocal,
		NameUniversal:        nameUniversal,
		Diffuse:              diffuse,
		Specular:             specular,
		SpecularStrength:     specularStrength,
		Ambient:              ambient,
		DrawingFlags:         drawingFlags,
		EdgeColor:            edgeColor,
		EdgeScale:            edgeScale,
		TextureIndex:         textureIndex,
		EnvironmentIndex:     environmentIndex,
		EnvironmentBlendMode: environmentBlendMode,
		ToonReference:        toonReference,
		ToonValue:            toonValue,
		Metadata:             metadata,
		SurfaceCount:         surfaceCount,
	}
}
