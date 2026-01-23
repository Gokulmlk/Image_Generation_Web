import express from "express";
import { TrainModel, GenerateImage, GenrateImagesFromPack } from "commen/types";
import { prismaClient } from "db";
import {S3Client} from "bun";
import { FalAIModel } from "./models/FalAIModel";
import dotenv from "dotenv";
dotenv.config();
console.log(S3Client);

const USER_ID = "clfuq1vgo0000l3mk2b9m4r5e";

const falAiModel = new FalAIModel();

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.json());

app.get("/pre-sign-url", async(req, res) => {


    const key = `model/${Date.now()}_${Math.random()}.zip`;
    const url = S3Client.presign(key, {
        accessKeyId: process.env.S3_ACCESS_KEY!,
        secretAccessKey: process.env.S3_SECRET_KEY!,
        endpoint: process.env.ENDPOINT!,
        bucket: process.env.BUCKET_NAME!,
        expiresIn : 60 *5
    })

    

    res.json({
        url,
        key
    });
});

app.post("/ai/trianing",async(req, res) => {
    const parsedBody = TrainModel.safeParse(req.body);
    const images = req.body.images;


    if (!parsedBody.success) {
        res.status(411).json({ message: "Invalid request"});
        return;
    }
    
    const {request_id, response_url} = await falAiModel.trainModel( parsedBody.data.zipUrl ,parsedBody.data.name);

    const data = await prismaClient.model.create({
        data: {
            name: parsedBody.data.name,
            type: parsedBody.data.type,
            age: parsedBody.data.age,
            ethinicity: parsedBody.data.ethinicity,
            eyeColor: parsedBody.data.eyeColor,
            bald: parsedBody.data.bald,
            userId:USER_ID,
            falAiRequestId: request_id,
            zipUrl: parsedBody.data.zipUrl
            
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
    
    const model =  await prismaClient.model.findUnique({
        where:{
            id: parsedBody.data.modelId
        }
    });

    if(!model || !model.tensorPath){
        res.status(411).json({ message: "Model not found"});
        return;
    }
    
    const { request_id, response_url} = await falAiModel.generateImage(parsedBody.data.prompt, model?.tensorPath);

    const data = await prismaClient.outputImages.create({
        data: {
            prompt: parsedBody.data.prompt,
            modelId: parsedBody.data.modelId,
            userId: USER_ID,
            imageUrl: "test",
            falAiRequestId: request_id
            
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

    let requestIds : {request_id: string }[] = await Promise.all(
        prompts.map((prompt) => 
            falAiModel.generateImage(prompt.prompt, parsedBody.data.modelId)));

    const images = await prismaClient.outputImages.createManyAndReturn({
        data: prompts.map((prompt, index) => ({
            prompt: prompt.prompt,
            modelId: parsedBody.data.modelId,
            userId: USER_ID,
            imageUrl: "test",
            falAiRequestId: requestIds[index]!.request_id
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

app.post("/fal-ai/webhook/train", async(req, res) => {
    console.log("Webhook received:", req.body);

    const requestId = req.body.request_id as string;

    await prismaClient.model.updateMany({
        where: {
            falAiRequestId: requestId
        },
        data:{
            trainingStatus: "Generated",
            tensorPath : req.body.tensor_path
        }
    })    
    res.json({ 
        message: "Webhook received" }); 
     
})

app.post("/fal-ai/webhook/image", async(req, res) => {
    console.log("Webhook received:", req.body);

    const requestId = req.body.requestId;

    await prismaClient.outputImages.updateMany({
        where:{
            falAiRequestId: requestId
        },
        data:{
            status: "Generated",
            imageUrl: req.body.image_url
        }
    })
    

    res.json({ 
        message: "Webhook received" }); 
     
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});