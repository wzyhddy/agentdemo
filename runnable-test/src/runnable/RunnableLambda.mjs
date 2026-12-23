import { config } from "dotenv";
config({path: new URL("../../.env", import.meta.url)});
import { RunnableLambda, RunnableSequence} from "@langchain/core/runnables";


const addOne = RunnableLambda.from((input) => {
    console.log(`输入: ${input}`);
    return input + 1;
});

const multiplyTwo = RunnableLambda.from((input) => {
    console.log(`输入: ${input}`);
    return input * 2;
});

const chain = RunnableSequence.from([
    addOne,
    multiplyTwo,
    addOne
]);

const result = await chain.invoke(5);
console.log(result);
