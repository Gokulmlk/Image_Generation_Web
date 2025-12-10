import { fal } from "@fal-ai/client"

import { BaseModel } from "./BaseModel";

export class FalAIModel  extends BaseModel {
    constructor(){ 
        super();
    }

    private async generateImage(prompt: string, tensorPath: string){
        const result = await fal.subscribe("fal-ai/flux-lora-fast-training", {
            input: {
            images_data_url: ""
            },
            logs: true,
            onQueueUpdate: (update) => {
             if (update.status === "IN_PROGRESS") {
                   update.logs.map((log) => log.message).forEach(console.log);
    }
  },
            

});
    
} 
}
