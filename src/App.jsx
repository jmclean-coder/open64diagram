import './App.css'

import { useState, useEffect } from 'react';
import { Download, Upload, RotateCcw, Grid, Edit, Save, Eye } from 'lucide-react';

const App = () => {
  const [mode, setMode] = useState('visual'); // 'visual' or 'text'
  const [mainGoal, setMainGoal] = useState('');
  const [areasOfFocus, setAreasOfFocus] = useState(Array(8).fill(''));
  const [actions, setActions] = useState(
    Array(8).fill(null).map(() => Array(8).fill(''))
  );
  const [textInput, setTextInput] = useState('');

  // Grid positions for each 3x3 section
  const gridSections = [
    { area: 0, startRow: 0, startCol: 0 }, // Top-left (0,0 to 2,2)
    { area: 1, startRow: 0, startCol: 3 }, // Top-center (0,3 to 2,5)
    { area: 2, startRow: 0, startCol: 6 }, // Top-right (0,6 to 2,8)
    { area: 3, startRow: 3, startCol: 0 }, // Middle-left (3,0 to 5,2)
    { area: 4, startRow: 3, startCol: 6 }, // Middle-right (3,6 to 5,8)
    { area: 5, startRow: 6, startCol: 0 }, // Bottom-left (6,0 to 8,2)
    { area: 6, startRow: 6, startCol: 3 }, // Bottom-center (6,3 to 8,5)
    { area: 7, startRow: 6, startCol: 6 }, // Bottom-right (6,6 to 8,8)
  ];

  // Center area positions (3x3 grid in the middle)
  const centerPositions = [
    { row: 3, col: 3 }, { row: 3, col: 4 }, { row: 3, col: 5 },
    { row: 4, col: 3 },                     { row: 4, col: 5 },
    { row: 5, col: 3 }, { row: 5, col: 4 }, { row: 5, col: 5 }
  ];

  const getCellContent = (row, col) => {
    // Main goal (center cell)
    if (row === 4 && col === 4) {
      return { type: 'main', content: mainGoal };
    }

    // Areas of focus (8 cells around center)
    const centerIndex = centerPositions.findIndex(pos => pos.row === row && pos.col === col);
    if (centerIndex !== -1) {
      return { type: 'area', content: areasOfFocus[centerIndex], index: centerIndex };
    }

    // Action cells (in the 8 outer 3x3 grids)
    for (let section of gridSections) {
      const relRow = row - section.startRow;
      const relCol = col - section.startCol;

      if (relRow >= 0 && relRow < 3 && relCol >= 0 && relCol < 3) {
        // Center cell of each 3x3 grid is for the area of focus
        if (relRow === 1 && relCol === 1) {
          return { type: 'area', content: areasOfFocus[section.area], index: section.area };
        }

        // Action cells around the area (8 positions around center)
        const actionPositions = [
          [0, 0], [0, 1], [0, 2],  // Top row
          [1, 0],         [1, 2],  // Middle row (skip center)
          [2, 0], [2, 1], [2, 2]   // Bottom row
        ];

        const actionIndex = actionPositions.findIndex(([r, c]) => r === relRow && c === relCol);
        if (actionIndex !== -1) {
          return {
            type: 'action',
            content: actions[section.area][actionIndex],
            areaIndex: section.area,
            actionIndex: actionIndex
          };
        }
      }
    }

    return { type: 'empty', content: '' };
  };

  const updateCell = (row, col, value) => {
    const cellInfo = getCellContent(row, col);

    if (cellInfo.type === 'main') {
      setMainGoal(value);
    } else if (cellInfo.type === 'area') {
      const newAreas = [...areasOfFocus];
      newAreas[cellInfo.index] = value;
      setAreasOfFocus(newAreas);
    } else if (cellInfo.type === 'action') {
      const newActions = [...actions];
      newActions[cellInfo.areaIndex][cellInfo.actionIndex] = value;
      setActions(newActions);
    }
  };

  const parseTextInput = (text) => {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line);

    let newMainGoal = '';
    let newAreas = Array(8).fill('');
    let newActions = Array(8).fill(null).map(() => Array(8).fill(''));

    let currentArea = -1;
    let currentActionIndex = 0;

    for (let line of lines) {
      // Skip harada code block markers
      if (line === '```harada' || line === '```') continue;

      // Count leading spaces to determine level
      const originalLine = text.split('\n').find(l => l.trim() === line) || '';
      const indent = originalLine.length - originalLine.trimLeft().length;

      if (indent === 0) {
        // Main goal
        newMainGoal = line;
        currentArea = -1;
      } else if (indent <= 3) {
        // Area of focus
        currentArea++;
        if (currentArea < 8) {
          newAreas[currentArea] = line;
          currentActionIndex = 0;
        }
      } else {
        // Action item
        if (currentArea >= 0 && currentArea < 8 && currentActionIndex < 8) {
          newActions[currentArea][currentActionIndex] = line;
          currentActionIndex++;
        }
      }
    }

    setMainGoal(newMainGoal);
    setAreasOfFocus(newAreas);
    setActions(newActions);
  };

  const generateTextOutput = () => {
    let output = '```harada\n';
    output += mainGoal + '\n';

    for (let i = 0; i < 8; i++) {
      if (areasOfFocus[i]) {
        output += `  ${areasOfFocus[i]}\n`;
        for (let j = 0; j < 8; j++) {
          if (actions[i][j]) {
            output += `    ${actions[i][j]}\n`;
          }
        }
      }
    }

    output += '```';
    return output;
  };

  useEffect(() => {
    if (mode === 'text') {
      setTextInput(generateTextOutput());
    }
  }, [mode, mainGoal, areasOfFocus, actions]);

  const handleTextSubmit = () => {
    parseTextInput(textInput);
    setMode('visual');
  };

  const resetDiagram = () => {
    if (confirm('Are you sure you want to reset the entire diagram? This will clear all your content.')) {
      setMainGoal('');
      setAreasOfFocus(Array(8).fill(''));
      setActions(Array(8).fill(null).map(() => Array(8).fill('')));
      setTextInput('');
    }
  };

  const saveDiagram = () => {
    const data = {
      mainGoal,
      areasOfFocus,
      actions,
      createdDate: new Date().toISOString()
    };

    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `open64-diagram-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const getCompletionStats = () => {
    let filled = 0;
    let total = 1 + 8 + (8 * 8); // main + areas + actions

    if (mainGoal.trim()) filled++;
    areasOfFocus.forEach(area => { if (area.trim()) filled++; });
    actions.forEach(areaActions => {
      areaActions.forEach(action => { if (action.trim()) filled++; });
    });

    return { filled, total, percentage: Math.round((filled / total) * 100) };
  };

  const stats = getCompletionStats();

  const renderVisualMode = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-9 gap-1 bg-gray-200 p-2 rounded-lg max-w-4xl mx-auto">
        {Array(9).fill(null).map((_, row) =>
          Array(9).fill(null).map((_, col) => {
            const cellInfo = getCellContent(row, col);

            let cellClass = "aspect-square p-1 text-xs border border-gray-300 rounded";

            if (cellInfo.type === 'main') {
              cellClass += " bg-blue-600 text-white font-bold text-center flex items-center justify-center";
            } else if (cellInfo.type === 'area') {
              cellClass += " bg-green-500 text-white font-semibold text-center flex items-center justify-center";
            } else if (cellInfo.type === 'action') {
              cellClass += " bg-yellow-100 text-gray-800";
            } else {
              cellClass += " bg-gray-100";
            }

            return (
              <div key={`${row}-${col}`} className={cellClass}>
                {cellInfo.type !== 'empty' ? (
                  <textarea
                    value={cellInfo.content}
                    onChange={(e) => updateCell(row, col, e.target.value)}
                    className="w-full h-full resize-none border-none outline-none bg-transparent text-center text-xs leading-tight"
                    placeholder={
                      cellInfo.type === 'main' ? 'Main Goal' :
                      cellInfo.type === 'area' ? 'Area' :
                      'Action'
                    }
                    rows={cellInfo.type === 'main' ? 2 : 1}
                  />
                ) : null}
              </div>
            );
          })
        )}
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">Legend:</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-blue-600 rounded"></div>
              <span>Main Goal (Center)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span>Areas of Focus (8 areas)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-yellow-100 border border-gray-300 rounded"></div>
              <span>Actions (8 per area)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTextMode = () => (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="text-lg font-semibold mb-2">Text Format Instructions:</h3>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• Main goal goes on the first line (no indentation)</li>
          <li>• Areas of focus are indented with 2 spaces</li>
          <li>• Actions are indented with 4 spaces</li>
          <li>• Each area should have up to 8 actions</li>
          <li>• You can include the ```harada code block markers or leave them out</li>
        </ul>
      </div>

      <div>
        <textarea
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          name="haradaText"
          id="haradaText"
          className="w-full h-96 p-4 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder='harada\nMain Goal Here\n  Area of Focus 1\n    Action 1\n    Action 2\n    Action 3\n    Action 4\n    Action 5\n    Action 6\n    Action 7\n    Action 8\n  Area of Focus 2\n    Action 1\n    Action 2\n    ...\n'
        />
      </div>

      <div className="flex justify-center">
        <button
          onClick={handleTextSubmit}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center space-x-2"
        >
          <Save size={18} />
          <span>Apply Changes & Switch to Visual</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto p-6 bg-white min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Open 64 Diagram Builder</h1>
        <p className="text-gray-600 mb-4">
          Create your Harada Method Open 64 diagram with 1 main goal, 8 areas of focus, and 8 actions per area (64 total action items) in a 9×9 grid.
        </p>

        {/* Stats and Controls */}
        <div className="bg-blue-50 p-4 rounded-lg flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div>
            <p className="text-blue-800 text-sm">
              <strong>Progress:</strong> {stats.filled}/{stats.total} items completed ({stats.percentage}%)
            </p>
            <div className="w-48 bg-blue-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${stats.percentage}%` }}
              ></div>
            </div>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => setMode(mode === 'visual' ? 'text' : 'visual')}
              className={`flex items-center space-x-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                mode === 'visual'
                  ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              {mode === 'visual' ? <Edit size={16} /> : <Grid size={16} />}
              <span>{mode === 'visual' ? 'Text Editor' : 'Visual Grid'}</span>
            </button>

            <button
              onClick={saveDiagram}
              className="flex items-center space-x-1 bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors"
            >
              <Download size={16} />
              <span>Save</span>
            </button>

            <button
              onClick={resetDiagram}
              className="flex items-center space-x-1 bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {mode === 'visual' ? renderVisualMode() : renderTextMode()}

      {/* Instructions */}
      <div className="mt-12 bg-gray-50 p-6 rounded-lg max-w-4xl mx-auto">
        <h3 className="text-lg font-semibold mb-4">How to Use the Open 64 Diagram:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-800 mb-2">Structure:</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• <strong>1 Main Goal</strong> in the center (blue cell)</li>
              <li>• <strong>8 Areas of Focus</strong> surrounding the main goal (green cells)</li>
              <li>• <strong>8 Actions per area</strong> in dedicated 3×3 grids (yellow cells)</li>
              <li>• <strong>Total: 64 action items</strong> to achieve your main goal</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-gray-800 mb-2">Tips:</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Start with your main goal, then identify 8 key areas</li>
              <li>• Each area should have 8 specific, actionable items</li>
              <li>• Use both visual and text modes for different workflows</li>
              <li>• Save your progress regularly</li>
              <li>• Review and update your diagram weekly</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;