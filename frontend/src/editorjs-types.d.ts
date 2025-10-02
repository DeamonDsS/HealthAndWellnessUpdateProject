// src/editorjs-types.d.ts

declare module '@editorjs/embed';
declare module '@editorjs/marker';
declare module 'editorjs-text-color-plugin';
declare module 'editorjs-inline-font-size-tool';
declare module 'editorjs-text-alignment-blocktune';
declare module  '@editorjs/bold';
declare module  '@editorjs/italic';
declare module  '@editorjs/underline';
// เพิ่ม process.env สำหรับแก้ไขปัญหา NODE_ENV
declare const process: {
  env: {
    NODE_ENV: 'development' | 'production' | 'test';
    [key: string]: string | undefined;
  }
};