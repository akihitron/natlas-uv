package pmx

type Header struct {
	Magic   string
	Version float32
}

type Globals struct {
	Encoding           byte
	AdditionalVec4Count byte
	VertexIndexSize    byte
	TextureIndexSize   byte
	MaterialIndexSize  byte
	BoneIndexSize      byte
	MorphIndexSize     byte
	RigidBodyIndexSize byte
}

type ModelInfo struct {
	NameLocal        string
	NameUniversal    string
	CommentLocal     string
	CommentUniversal string
}

type DeformType byte

const (
	DeformBDEF1 DeformType = 0
	DeformBDEF2 DeformType = 1
	DeformBDEF4 DeformType = 2
	DeformSDEF  DeformType = 3
	DeformQDEF  DeformType = 4
)

type Deform interface {
	Type() DeformType
}

type BDEF1 struct {
	BoneIndex int32
}

func (d BDEF1) Type() DeformType { return DeformBDEF1 }

type BDEF2 struct {
	BoneIndex1 int32
	BoneIndex2 int32
	Weight1    float32
}

func (d BDEF2) Type() DeformType { return DeformBDEF2 }

type BDEF4 struct {
	BoneIndex1 int32
	BoneIndex2 int32
	BoneIndex3 int32
	BoneIndex4 int32
	Weight1    float32
	Weight2    float32
	Weight3    float32
	Weight4    float32
}

func (d BDEF4) Type() DeformType { return DeformBDEF4 }

type SDEF struct {
	BoneIndex1 int32
	BoneIndex2 int32
	Weight1    float32
	C          [3]float32
	R0         [3]float32
	R1         [3]float32
}

func (d SDEF) Type() DeformType { return DeformSDEF }

type QDEF struct {
	BoneIndex1 int32
	BoneIndex2 int32
	BoneIndex3 int32
	BoneIndex4 int32
	Weight1    float32
	Weight2    float32
	Weight3    float32
	Weight4    float32
}

func (d QDEF) Type() DeformType { return DeformQDEF }

type Vertex struct {
	Position       [3]float32
	Normal         [3]float32
	UV             [2]float32
	AdditionalVec4s [][4]float32
	Deform         Deform
	EdgeScale      float32
}

type Face struct {
	Indices [3]uint32
}

type Texture struct {
	Path string
}

type Material struct {
	NameLocal            string
	NameUniversal        string
	Diffuse              [4]float32
	Specular             [3]float32
	SpecularStrength     float32
	Ambient              [3]float32
	DrawingFlags         byte
	EdgeColor            [4]float32
	EdgeScale            float32
	TextureIndex         int32
	EnvironmentIndex     int32
	EnvironmentBlendMode byte
	ToonReference        byte
	ToonValue            int32
	Metadata             string
	SurfaceCount         int32
}

type Model struct {
	Header        Header
	Globals       Globals
	ModelInfo     ModelInfo
	Vertices      []Vertex
	Faces         []Face
	Textures      []Texture
	Materials     []Material
	RemainingData []byte
}
