declare global {
    // ประกาศตัวแปรชนิด global ที่เรากำหนดใน vite.config.ts
    const __API_URL__: string;
    
    interface Window {
      __API_URL__: string;
    }
  }
  
  export {}