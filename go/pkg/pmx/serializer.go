package pmx

func Serialize(model *Model) []byte {
	writer := NewBinaryWriter()

	writeHeader(writer, model)
	writeGlobals(writer, &model.Globals)

	writer.SetEncoding(model.Globals.Encoding)

	writeModelInfo(writer, &model.ModelInfo)
	writeVertices(writer, model.Vertices, &model.Globals)
	writeFaces(writer, model.Faces, &model.Globals)
	writeTextures(writer, model.Textures)
	writeMaterials(writer, model.Materials, &model.Globals)

	writer.WriteBytes(model.RemainingData)

	return writer.Bytes()
}

func writeHeader(writer *BinaryWriter, model *Model) {
	writer.WriteChars(model.Header.Magic)
	writer.WriteFloat32(model.Header.Version)
}

func writeGlobals(writer *BinaryWriter, globals *Globals) {
	writer.WriteUint8(8)
	writer.WriteUint8(globals.Encoding)
	writer.WriteUint8(globals.AdditionalVec4Count)
	writer.WriteUint8(globals.VertexIndexSize)
	writer.WriteUint8(globals.TextureIndexSize)
	writer.WriteUint8(globals.MaterialIndexSize)
	writer.WriteUint8(globals.BoneIndexSize)
	writer.WriteUint8(globals.MorphIndexSize)
	writer.WriteUint8(globals.RigidBodyIndexSize)
}

func writeModelInfo(writer *BinaryWriter, modelInfo *ModelInfo) {
	writer.WriteText(modelInfo.NameLocal)
	writer.WriteText(modelInfo.NameUniversal)
	writer.WriteText(modelInfo.CommentLocal)
	writer.WriteText(modelInfo.CommentUniversal)
}

func writeVertices(writer *BinaryWriter, vertices []Vertex, globals *Globals) {
	writer.WriteInt32(int32(len(vertices)))

	for i := range vertices {
		writeVertex(writer, &vertices[i], globals)
	}
}

func writeVertex(writer *BinaryWriter, vertex *Vertex, globals *Globals) {
	writer.WriteVec3(vertex.Position)
	writer.WriteVec3(vertex.Normal)
	writer.WriteVec2(vertex.UV)

	for _, vec4 := range vertex.AdditionalVec4s {
		writer.WriteVec4(vec4)
	}

	writer.WriteUint8(byte(vertex.Deform.Type()))
	writeDeform(writer, vertex.Deform, globals.BoneIndexSize)

	writer.WriteFloat32(vertex.EdgeScale)
}

func writeDeform(writer *BinaryWriter, deform Deform, boneIndexSize byte) {
	switch d := deform.(type) {
	case BDEF1:
		writer.WriteIndex(d.BoneIndex, boneIndexSize, false)

	case BDEF2:
		writer.WriteIndex(d.BoneIndex1, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex2, boneIndexSize, false)
		writer.WriteFloat32(d.Weight1)

	case BDEF4:
		writer.WriteIndex(d.BoneIndex1, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex2, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex3, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex4, boneIndexSize, false)
		writer.WriteFloat32(d.Weight1)
		writer.WriteFloat32(d.Weight2)
		writer.WriteFloat32(d.Weight3)
		writer.WriteFloat32(d.Weight4)

	case SDEF:
		writer.WriteIndex(d.BoneIndex1, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex2, boneIndexSize, false)
		writer.WriteFloat32(d.Weight1)
		writer.WriteVec3(d.C)
		writer.WriteVec3(d.R0)
		writer.WriteVec3(d.R1)

	case QDEF:
		writer.WriteIndex(d.BoneIndex1, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex2, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex3, boneIndexSize, false)
		writer.WriteIndex(d.BoneIndex4, boneIndexSize, false)
		writer.WriteFloat32(d.Weight1)
		writer.WriteFloat32(d.Weight2)
		writer.WriteFloat32(d.Weight3)
		writer.WriteFloat32(d.Weight4)
	}
}

func writeFaces(writer *BinaryWriter, faces []Face, globals *Globals) {
	writer.WriteInt32(int32(len(faces) * 3))

	for _, face := range faces {
		writer.WriteIndex(int32(face.Indices[0]), globals.VertexIndexSize, true)
		writer.WriteIndex(int32(face.Indices[1]), globals.VertexIndexSize, true)
		writer.WriteIndex(int32(face.Indices[2]), globals.VertexIndexSize, true)
	}
}

func writeTextures(writer *BinaryWriter, textures []Texture) {
	writer.WriteInt32(int32(len(textures)))

	for _, texture := range textures {
		writer.WriteText(texture.Path)
	}
}

func writeMaterials(writer *BinaryWriter, materials []Material, globals *Globals) {
	writer.WriteInt32(int32(len(materials)))

	for i := range materials {
		writeMaterial(writer, &materials[i], globals)
	}
}

func writeMaterial(writer *BinaryWriter, material *Material, globals *Globals) {
	writer.WriteText(material.NameLocal)
	writer.WriteText(material.NameUniversal)
	writer.WriteVec4(material.Diffuse)
	writer.WriteVec3(material.Specular)
	writer.WriteFloat32(material.SpecularStrength)
	writer.WriteVec3(material.Ambient)
	writer.WriteUint8(material.DrawingFlags)
	writer.WriteVec4(material.EdgeColor)
	writer.WriteFloat32(material.EdgeScale)
	writer.WriteIndex(material.TextureIndex, globals.TextureIndexSize, false)
	writer.WriteIndex(material.EnvironmentIndex, globals.TextureIndexSize, false)
	writer.WriteUint8(material.EnvironmentBlendMode)
	writer.WriteUint8(material.ToonReference)

	if material.ToonReference == 0 {
		writer.WriteIndex(material.ToonValue, globals.TextureIndexSize, false)
	} else {
		writer.WriteInt8(int8(material.ToonValue))
	}

	writer.WriteText(material.Metadata)
	writer.WriteInt32(material.SurfaceCount)
}
