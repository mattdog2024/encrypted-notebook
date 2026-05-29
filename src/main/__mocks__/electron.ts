export const app = {
  getPath: (name: string) => {
    if (name === 'userData') {
      return process.env.ELECTRON_USER_DATA_PATH || process.cwd();
    }
    if (name === 'exe' || name === 'appData' || name === 'home') {
      return process.cwd();
    }
    return process.cwd();
  },
  getAppPath: () => process.cwd(),
  isPackaged: false,
  requestSingleInstanceLock: () => true,
  quit: jest.fn(),
  whenReady: () => Promise.resolve(),
  on: jest.fn()
};

export const BrowserWindow = jest.fn().mockImplementation(() => ({
  loadURL: jest.fn(),
  loadFile: jest.fn(),
  once: jest.fn(),
  on: jest.fn(),
  show: jest.fn(),
  isMinimized: jest.fn(() => false),
  restore: jest.fn(),
  focus: jest.fn(),
  webContents: {
    openDevTools: jest.fn()
  }
}));

(BrowserWindow as any).getAllWindows = jest.fn(() => []);

export const ipcMain = {
  handle: jest.fn()
};
