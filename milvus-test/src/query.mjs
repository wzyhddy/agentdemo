import { config } from "dotenv";
config({ path: new URL("../../.env", import.meta.url) });
import { MilvusClient, MetricType } from '@zilliz/milvus2-sdk-node';
import { OpenAIEmbeddings } from "@langchain/openai";

const COLLECTION_NAME = "ai_diary";
const VECTOR_DIM = 1024;
const embeddings = new OpenAIEmbeddings({
    apiKey: process.env.EMBEDDINGS_API_KEY,
    model: process.env.EMBEDDINGS_MODEL_NAME, // "BAAI/bge-m3"
    temperature: 0,
    configuration: {
        baseURL: process.env.EMBEDDINGS_BASE_URL
    },
    check_embedding_ctx_length: false, // ✅ 新增
});
const client = new MilvusClient({
        address: 'localhost:19530',
    }
);

async function getEmbedding(text) {
    return await embeddings.embedQuery(text);
}

async function main() {
    try {
        console.log('Connecting to Milvus...');
        await client.connectPromise;
        console.log('✓ Connected\n');

        // 向量搜索
        console.log('Searching for similar diary entries...');
        const query = '我做饭或学习的日记';
        console.log(`Query: "${query}"\n`);

        const queryVector = await getEmbedding(query);
        const searchResult = await client.search({
            collection_name: COLLECTION_NAME,
            vector: queryVector,
            limit: 2,
            metric_type: MetricType.COSINE,
            output_fields: ['id', 'content', 'date', 'mood', 'tags']
        });

        console.log(`Found ${searchResult.results.length} results:\n`);
        searchResult.results.forEach((item, index) => {
            console.log(`${index + 1}. [Score: ${item.score.toFixed(4)}]`);
            console.log(`   ID: ${item.id}`);
            console.log(`   Date: ${item.date}`);
            console.log(`   Mood: ${item.mood}`);
            console.log(`   Tags: ${item.tags?.join(', ')}`);
            console.log(`   Content: ${item.content}\n`);
        });

    } catch (error) {
        console.error('Error:', error.message);
    }
}

main();
