package atlas

type Size struct {
	Width  int `json:"width"`
	Height int `json:"height"`
}

type Position struct {
	X int `json:"x"`
	Y int `json:"y"`
}

type UVTransform struct {
	OffsetU float32 `json:"offsetU"`
	OffsetV float32 `json:"offsetV"`
	ScaleU  float32 `json:"scaleU"`
	ScaleV  float32 `json:"scaleV"`
}

type Texture struct {
	Name         string      `json:"name"`
	OriginalSize Size        `json:"originalSize"`
	Position     Position    `json:"position"`
	Size         Size        `json:"size"`
	UV           UVTransform `json:"uv"`
}

type Definition struct {
	AtlasSize Size      `json:"atlasSize"`
	Textures  []Texture `json:"textures"`
}
