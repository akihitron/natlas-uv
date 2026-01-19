export class BinaryReader {
    private view: DataView;
    private offset: number = 0;
    private encoding: number = 0;

    constructor(buffer: ArrayBuffer) {
        this.view = new DataView(buffer);
    }

    setEncoding(encoding: number): void {
        this.encoding = encoding;
    }

    getOffset(): number {
        return this.offset;
    }

    getRemainingBytes(): Uint8Array {
        return new Uint8Array(this.view.buffer, this.offset);
    }

    readInt8(): number {
        const value = this.view.getInt8(this.offset);
        this.offset += 1;
        return value;
    }

    readUint8(): number {
        const value = this.view.getUint8(this.offset);
        this.offset += 1;
        return value;
    }

    readInt16(): number {
        const value = this.view.getInt16(this.offset, true);
        this.offset += 2;
        return value;
    }

    readUint16(): number {
        const value = this.view.getUint16(this.offset, true);
        this.offset += 2;
        return value;
    }

    readInt32(): number {
        const value = this.view.getInt32(this.offset, true);
        this.offset += 4;
        return value;
    }

    readUint32(): number {
        const value = this.view.getUint32(this.offset, true);
        this.offset += 4;
        return value;
    }

    readFloat32(): number {
        const value = this.view.getFloat32(this.offset, true);
        this.offset += 4;
        return value;
    }

    readBytes(length: number): Uint8Array {
        const bytes = new Uint8Array(this.view.buffer, this.offset, length);
        this.offset += length;
        return bytes;
    }

    readChars(length: number): string {
        const bytes = this.readBytes(length);
        return String.fromCharCode(...bytes);
    }

    readIndex(size: number, unsigned: boolean = false): number {
        switch (size) {
            case 1:
                return unsigned ? this.readUint8() : this.readInt8();
            case 2:
                return unsigned ? this.readUint16() : this.readInt16();
            case 4:
                return this.readInt32();
            default:
                throw new Error(`Invalid index size: ${size}`);
        }
    }

    readText(): string {
        const length = this.readInt32();
        if (length === 0) {
            return '';
        }

        const bytes = this.readBytes(length);

        if (this.encoding === 0) {
            return this.decodeUtf16LE(bytes);
        } else {
            return this.decodeUtf8(bytes);
        }
    }

    private decodeUtf16LE(bytes: Uint8Array): string {
        const alignedBuffer = new ArrayBuffer(bytes.byteLength);
        new Uint8Array(alignedBuffer).set(bytes);
        const uint16Array = new Uint16Array(alignedBuffer);
        return String.fromCharCode(...uint16Array);
    }

    private decodeUtf8(bytes: Uint8Array): string {
        const decoder = new TextDecoder('utf-8');
        return decoder.decode(bytes);
    }

    readVec2(): [number, number] {
        return [this.readFloat32(), this.readFloat32()];
    }

    readVec3(): [number, number, number] {
        return [this.readFloat32(), this.readFloat32(), this.readFloat32()];
    }

    readVec4(): [number, number, number, number] {
        return [
            this.readFloat32(),
            this.readFloat32(),
            this.readFloat32(),
            this.readFloat32(),
        ];
    }
}
