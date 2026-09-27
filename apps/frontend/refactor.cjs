const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'src', 'index.css');

const customSelectCSS = `
/* Custom Select Component */
.custom-select-container {
  position: relative;
  width: 100%;
}

.custom-select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 12px 16px;
  background-color: rgba(255, 255, 255, 0.04);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1), inset 0 1px 1px rgba(255, 255, 255, 0.05);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  font-size: 15px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  user-select: none;
}

.custom-select-trigger:hover {
  background-color: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15), inset 0 1px 1px rgba(255, 255, 255, 0.1);
  color: #fff;
}

.custom-select-trigger:focus {
  outline: none;
  background-color: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.4);
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.1), 0 8px 24px rgba(0, 0, 0, 0.2);
}

.custom-select-icon {
  transition: transform 0.3s ease;
  color: rgba(255, 255, 255, 0.7);
}

.custom-select-icon.open {
  transform: rotate(180deg);
}

.custom-select-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  background-color: #121212;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 8px;
  z-index: 50;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  max-height: 300px;
  overflow-y: auto;
}

.custom-select-dropdown::-webkit-scrollbar {
  width: 6px;
}
.custom-select-dropdown::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}
.custom-select-dropdown::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.custom-select-option {
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
  color: rgba(255, 255, 255, 0.7);
  font-size: 15px;
  font-weight: 500;
}

.custom-select-option:hover {
  background-color: rgba(255, 255, 255, 0.05);
  color: #fff;
}

.custom-select-option.selected {
  background-color: #ffffff;
  color: #000;
  font-weight: 600;
}
`;
if(!fs.readFileSync(cssPath, 'utf8').includes('custom-select-container')) {
  fs.appendFileSync(cssPath, customSelectCSS);
}

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.tsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('<select')) {
        // We need to replace <select with <Select and </select> with </Select>
        content = content.replace(/<select\b/g, '<Select');
        content = content.replace(/<\/select>/g, '</Select>');
        
        // Add import statement for Select
        // Calculate relative path to src/components/common/Select
        const srcPath = path.join(__dirname, 'src');
        const relativeToSrc = path.relative(path.dirname(fullPath), srcPath);
        let importPath = path.join(relativeToSrc, 'components/common/Select').replace(/\\/g, '/');
        if (!importPath.startsWith('.')) {
          importPath = './' + importPath; // just in case it's in the same folder
        }
        if (importPath === './components/common/Select') {
            // inside src directly
            importPath = './components/common/Select';
        }
        
        if (!content.includes('import { Select }') && !content.includes('import {Select}')) {
          // add to top
          content = `import { Select } from '${importPath}';\n` + content;
        }

        fs.writeFileSync(fullPath, content);
      }
    }
  }
}

processDirectory(path.join(__dirname, 'src'));
