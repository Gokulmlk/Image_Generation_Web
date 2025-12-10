import express from "express";
import { TrainModel, GenerateImage, GenrateImagesFromPack } from "commen/types";

import { prismaClient } from "db";

const USER_ID = "clfuq1vgo0000l3mk2b9m4r5e";
console.log(process.env.FAL_KEY);

const PORT = process.env.PORT || 4000;
const app = express();
app.use(express.json());

app.post("/ai/trianing",async(req, res) => {
    const parsedBody = TrainModel.safeParse(req.body);

    if (!parsedBody.success) {
        res.status(411).json({ message: "Invalid request"});
        return;
    }
    
    const data = await prismaClient.model.create({
        data: {
            name: parsedBody.data.name,
            type: parsedBody.data.type,
            age: parsedBody.data.age,
            ethinicity: parsedBody.data.ethinicity,
            eyeColor: parsedBody.data.eyeColor,
            bald: parsedBody.data.bald,
            userId:USER_ID
            
        }
    });

    res.json({
        modelId: data.id
    })
});



app.post("/ai/generate", async(req, res) => {
    const parsedBody = GenerateImage.safeParse(req.body);

    if (!parsedBody.success) {
        res.status(411).json({ message: "Invalid request"});
        return;
    }   

    const data = await prismaClient.outputImages.create({
        data: {
            prompt: parsedBody.data.prompt,
            modelId: parsedBody.data.modelId,
            userId: USER_ID,
            imageUrl: "test"
            
        }
    });

    res.json({
        outputImageId: data.id
    });
});


app.post("/pack/generate", async(req, res) => {
    const parsedBody = GenrateImagesFromPack.safeParse(req.body);

    if (!parsedBody.success) {
        res.status(411).json({ message: "Invalid request"});
        return;
    }       
    
    const prompts = await prismaClient.packPrompts.findMany({
        where: {
            packId: parsedBody.data.packId
        }
    });

    const images = await prismaClient.outputImages.createManyAndReturn({
        data: prompts.map((prompt) => ({
            prompt: prompt.prompt,
            modelId: parsedBody.data.modelId,
            userId: USER_ID,
            imageUrl: "test"
        }))
    });

    res.json({
        images: images.map((image) => image.id)
    });
});



app.get("/pack/bulk", async(req, res) => {
    const parsedBody = GenrateImagesFromPack.safeParse(req.body);

    if (!parsedBody.success) {
        res.status(411).json({ message: "Invalid request"});
        return;
    }

    const packs = await prismaClient.packs.findMany({});
    res.json({
        packs
    });
});
app.get("/image/:id", async(req, res) => {
 const images = req.query.images as string[];
 const limit = req.query.limit as string ?? "10" ;
 const offset = req.query.offset as string  ?? "0" ;

 const imageData = await prismaClient.outputImages.findMany({
    where: {
        id: {
            in: images },
        userId: USER_ID
    },
    skip: parseInt(offset), 
    take: parseInt(limit)  
 });
    res.json({  
    images: imageData   
    });
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});