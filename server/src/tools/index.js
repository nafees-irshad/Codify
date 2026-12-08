import readFile from "./readFile.js";
import writeFile from "./writeFile.js";
import editFile from "./editFile.js";
import glob from "./glob.js";
import grep from "./grep.js";
import runCommand from "./runCommand.js";

export const allTools = [readFile, writeFile, editFile, glob, grep, runCommand];
