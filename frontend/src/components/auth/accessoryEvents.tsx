const accessoryEvents = {
  listeners: [] as Array<(accessory: string) => void>,
  
  emit: (accessory: string) => {
    console.log("Emitting accessory change:", accessory);
    accessoryEvents.listeners.forEach(listener => listener(accessory));
  },
  
  subscribe: (listener: (accessory: string) => void) => {
    accessoryEvents.listeners.push(listener);
    console.log("Subscribed to accessory events. Total listeners:", accessoryEvents.listeners.length);
    
    // Return unsubscribe function
    return () => {
      accessoryEvents.listeners = accessoryEvents.listeners.filter(l => l !== listener);
      console.log("Unsubscribed from accessory events. Remaining listeners:", accessoryEvents.listeners.length);
    };
  }
};

export { accessoryEvents };