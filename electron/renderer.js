const state = {
    pmxPath: null,
    texturePath: null,
    jsonPath: null,
};

const FILE_EXTENSIONS = {
    pmx: ['.pmx'],
    texture: ['.png', '.jpg', '.jpeg', '.bmp', '.tga'],
    json: ['.json'],
};

const elements = {
    dropZone: document.getElementById('drop-zone'),
    pmxItem: document.getElementById('pmx-item'),
    textureItem: document.getElementById('texture-item'),
    jsonItem: document.getElementById('json-item'),
    pmxName: document.getElementById('pmx-name'),
    textureName: document.getElementById('texture-name'),
    jsonName: document.getElementById('json-name'),
    pmxClear: document.getElementById('pmx-clear'),
    textureClear: document.getElementById('texture-clear'),
    jsonClear: document.getElementById('json-clear'),
    processBtn: document.getElementById('process-btn'),
    btnText: document.querySelector('.btn-text'),
    btnLoading: document.querySelector('.btn-loading'),
    result: document.getElementById('result'),
    error: document.getElementById('error'),
};

function init() {
    setupDropZone();
    setupClearButtons();
    elements.processBtn.addEventListener('click', handleProcess);
}

function setupDropZone() {
    const zone = elements.dropZone;

    zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('drag-over');
    });

    zone.addEventListener('dragleave', () => {
        zone.classList.remove('drag-over');
    });

    zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        handleFiles(Array.from(e.dataTransfer.files));
    });

    zone.addEventListener('click', async () => {
        const filePath = await window.api.selectFile({
            filters: [
                { name: 'All Supported', extensions: ['pmx', 'png', 'jpg', 'jpeg', 'bmp', 'tga', 'json'] },
                { name: 'PMX Files', extensions: ['pmx'] },
                { name: 'Image Files', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'tga'] },
                { name: 'JSON Files', extensions: ['json'] },
            ],
            multiple: true,
        });
        if (filePath) {
            if (Array.isArray(filePath)) {
                handleFilePaths(filePath);
            } else {
                handleFilePaths([filePath]);
            }
        }
    });

    document.body.addEventListener('dragover', (e) => e.preventDefault());
    document.body.addEventListener('drop', (e) => {
        e.preventDefault();
        handleFiles(Array.from(e.dataTransfer.files));
    });
}

function setupClearButtons() {
    elements.pmxClear.addEventListener('click', (e) => {
        e.stopPropagation();
        clearFile('pmx');
    });
    elements.textureClear.addEventListener('click', (e) => {
        e.stopPropagation();
        clearFile('texture');
    });
    elements.jsonClear.addEventListener('click', (e) => {
        e.stopPropagation();
        clearFile('json');
    });
}

function handleFiles(files) {
    for (const file of files) {
        const filePath = window.api.getPathForFile(file);
        if (!filePath) continue;
        assignFileByExtension(filePath, file.name);
    }
}

function handleFilePaths(paths) {
    for (const filePath of paths) {
        const fileName = filePath.split(/[/\\]/).pop();
        assignFileByExtension(filePath, fileName);
    }
}

function assignFileByExtension(filePath, fileName) {
    const name = fileName.toLowerCase();

    for (const [type, extensions] of Object.entries(FILE_EXTENSIONS)) {
        if (extensions.some(ext => name.endsWith(ext))) {
            setFile(type, filePath, fileName);
            return;
        }
    }
}

function setFile(type, filePath, fileName) {
    if (!filePath) return;
    if (!fileName) fileName = filePath.split(/[/\\]/).pop();

    switch (type) {
        case 'pmx':
            state.pmxPath = filePath;
            elements.pmxName.textContent = fileName;
            elements.pmxItem.classList.add('has-file');
            elements.pmxClear.style.display = 'block';
            break;
        case 'texture':
            state.texturePath = filePath;
            elements.textureName.textContent = fileName;
            elements.textureItem.classList.add('has-file');
            elements.textureClear.style.display = 'block';
            break;
        case 'json':
            state.jsonPath = filePath;
            elements.jsonName.textContent = fileName;
            elements.jsonItem.classList.add('has-file');
            elements.jsonClear.style.display = 'block';
            break;
    }

    updateProcessButton();
}

function clearFile(type) {
    switch (type) {
        case 'pmx':
            state.pmxPath = null;
            elements.pmxName.textContent = 'Not selected';
            elements.pmxItem.classList.remove('has-file');
            elements.pmxClear.style.display = 'none';
            break;
        case 'texture':
            state.texturePath = null;
            elements.textureName.textContent = 'Not selected';
            elements.textureItem.classList.remove('has-file');
            elements.textureClear.style.display = 'none';
            break;
        case 'json':
            state.jsonPath = null;
            elements.jsonName.textContent = 'Not selected';
            elements.jsonItem.classList.remove('has-file');
            elements.jsonClear.style.display = 'none';
            break;
    }
    updateProcessButton();
}

function updateProcessButton() {
    const allFilesSet = state.pmxPath && state.texturePath && state.jsonPath;
    elements.processBtn.disabled = !allFilesSet;
}

async function handleProcess() {
    if (!state.pmxPath || !state.texturePath || !state.jsonPath) {
        return;
    }

    elements.btnText.style.display = 'none';
    elements.btnLoading.style.display = 'inline';
    elements.processBtn.disabled = true;
    elements.result.style.display = 'none';
    elements.error.style.display = 'none';

    try {
        const result = await window.api.processPmx({
            pmxPath: state.pmxPath,
            atlasTexturePath: state.texturePath,
            atlasJsonPath: state.jsonPath,
        });

        if (result.success) {
            showResult(result);
        } else {
            showError(result.error);
        }
    } catch (err) {
        showError(err.message);
    } finally {
        elements.btnText.style.display = 'inline';
        elements.btnLoading.style.display = 'none';
        updateProcessButton();
    }
}

function showResult(result) {
    document.getElementById('result-model').textContent = result.modelName || 'Unknown';
    document.getElementById('result-vertices').textContent = result.vertexCount.toLocaleString();
    document.getElementById('result-faces').textContent = result.faceCount.toLocaleString();
    document.getElementById('result-remapped').textContent = `${result.remappedMaterials} / ${result.remappedMaterials + result.skippedMaterials} materials`;
    document.getElementById('result-transformed').textContent = `${result.transformedVertices.toLocaleString()} vertices`;
    document.getElementById('result-output').textContent = result.outputPath;

    elements.result.style.display = 'block';
    elements.error.style.display = 'none';
}

function showError(message) {
    document.getElementById('error-message').textContent = message;
    elements.error.style.display = 'block';
    elements.result.style.display = 'none';
}

init();
