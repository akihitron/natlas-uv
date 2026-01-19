package pmx

import (
	"encoding/binary"
	"fmt"
	"math"
	"unicode/utf16"
)

type BinaryReader struct {
	data     []byte
	offset   int
	encoding byte
}

func NewBinaryReader(data []byte) *BinaryReader {
	return &BinaryReader{
		data:     data,
		offset:   0,
		encoding: 0,
	}
}

func (r *BinaryReader) SetEncoding(encoding byte) {
	r.encoding = encoding
}

func (r *BinaryReader) Offset() int {
	return r.offset
}

func (r *BinaryReader) RemainingBytes() []byte {
	return r.data[r.offset:]
}

func (r *BinaryReader) ReadInt8() int8 {
	value := int8(r.data[r.offset])
	r.offset++
	return value
}

func (r *BinaryReader) ReadUint8() byte {
	value := r.data[r.offset]
	r.offset++
	return value
}

func (r *BinaryReader) ReadInt16() int16 {
	value := int16(binary.LittleEndian.Uint16(r.data[r.offset:]))
	r.offset += 2
	return value
}

func (r *BinaryReader) ReadUint16() uint16 {
	value := binary.LittleEndian.Uint16(r.data[r.offset:])
	r.offset += 2
	return value
}

func (r *BinaryReader) ReadInt32() int32 {
	value := int32(binary.LittleEndian.Uint32(r.data[r.offset:]))
	r.offset += 4
	return value
}

func (r *BinaryReader) ReadUint32() uint32 {
	value := binary.LittleEndian.Uint32(r.data[r.offset:])
	r.offset += 4
	return value
}

func (r *BinaryReader) ReadFloat32() float32 {
	bits := binary.LittleEndian.Uint32(r.data[r.offset:])
	r.offset += 4
	return float32FromBits(bits)
}

func (r *BinaryReader) ReadBytes(length int) []byte {
	bytes := make([]byte, length)
	copy(bytes, r.data[r.offset:r.offset+length])
	r.offset += length
	return bytes
}

func (r *BinaryReader) ReadChars(length int) string {
	bytes := r.ReadBytes(length)
	return string(bytes)
}

func (r *BinaryReader) ReadIndex(size byte, unsigned bool) int32 {
	switch size {
	case 1:
		if unsigned {
			return int32(r.ReadUint8())
		}
		return int32(r.ReadInt8())
	case 2:
		if unsigned {
			return int32(r.ReadUint16())
		}
		return int32(r.ReadInt16())
	case 4:
		return r.ReadInt32()
	default:
		panic(fmt.Sprintf("invalid index size: %d", size))
	}
}

func (r *BinaryReader) ReadText() string {
	length := r.ReadInt32()
	if length == 0 {
		return ""
	}

	bytes := r.ReadBytes(int(length))

	if r.encoding == 0 {
		return decodeUTF16LE(bytes)
	}
	return string(bytes)
}

func (r *BinaryReader) ReadVec2() [2]float32 {
	return [2]float32{r.ReadFloat32(), r.ReadFloat32()}
}

func (r *BinaryReader) ReadVec3() [3]float32 {
	return [3]float32{r.ReadFloat32(), r.ReadFloat32(), r.ReadFloat32()}
}

func (r *BinaryReader) ReadVec4() [4]float32 {
	return [4]float32{r.ReadFloat32(), r.ReadFloat32(), r.ReadFloat32(), r.ReadFloat32()}
}

func decodeUTF16LE(data []byte) string {
	if len(data)%2 != 0 {
		data = append(data, 0)
	}

	u16s := make([]uint16, len(data)/2)
	for i := 0; i < len(u16s); i++ {
		u16s[i] = binary.LittleEndian.Uint16(data[i*2:])
	}

	return string(utf16.Decode(u16s))
}

func float32FromBits(bits uint32) float32 {
	return math.Float32frombits(bits)
}
