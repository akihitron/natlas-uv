package atlas

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
)

func Load(filePath string) (*Definition, error) {
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, err
	}

	var def Definition
	if err := json.Unmarshal(data, &def); err != nil {
		return nil, err
	}

	return &def, nil
}

func BuildTextureMap(def *Definition) map[string]*Texture {
	m := make(map[string]*Texture)

	for i := range def.Textures {
		normalizedName := NormalizeTextureName(def.Textures[i].Name)
		m[normalizedName] = &def.Textures[i]
	}

	return m
}

func NormalizeTextureName(name string) string {
	baseName := filepath.Base(name)
	baseName = strings.ReplaceAll(baseName, "\\", "/")
	if idx := strings.LastIndex(baseName, "/"); idx >= 0 {
		baseName = baseName[idx+1:]
	}
	return strings.ToLower(baseName)
}
