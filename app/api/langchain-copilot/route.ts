import { NextRequest } from "next/server";
import { Message as VercelChatMessage } from "ai";
import { Runnable } from "@langchain/core/runnables";
import { StreamingTextResponse, LangChainStream } from "ai";
import { ChatOpenAI } from "@langchain/openai";
import { AgentExecutor, createOpenAIToolsAgent } from "@langchain/classic/agents";
import {
  SystemMessage,
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";
import { climateTools } from "@/lib/langchain/tools";
import { SerpAPI } from "@langchain/community/tools/serpapi";
import { Calculator } from "@langchain/community/tools/calculator";

import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from "@langchain/core/prompts";

export const runtime = "edge";

const AGENT_SYSTEM_PROMPT = `You are a powerful AI assistant who can help with a variety of tasks. 
You have access to a set of tools that you can use to answer questions.
You should always use the tools when appropriate.
If you cannot find an answer, you should say so.`;

/**
 *
 * @param model
 * @param tools
 * @returns
 */
async function initializeAgent(
  model: ChatOpenAI,
  tools: any[]
): Promise<AgentExecutor> {
  const prompt = ChatPromptTemplate.fromMessages([
    ["system", AGENT_SYSTEM_PROMPT],
    new MessagesPlaceholder("chat_history"),
    ["human", "{input}"],
    new MessagesPlaceholder("agent_scratchpad"),
  ]);

  const agent = await createOpenAIToolsAgent({
    llm: model,
    tools,
    prompt,
  });

  return new AgentExecutor({
    agent,
    tools,
    verbose: true,
  });
}

/**
 * Converts Vercel AI SDK messages to LangChain messages.
 * @param messages
 * @returns
 */
function toLangChainMessages(messages: VercelChatMessage[]) {
  return messages.map((message) => {
    if (message.role === "user") {
      return new HumanMessage(message.content);
    } else if (message.role === "assistant") {
      return new AIMessage(message.content);
    } else {
      return new SystemMessage(message.content);
    }
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { stream, handlers } = LangChainStream();

  const model = new ChatOpenAI({
    modelName: "gpt-4-0613",
    temperature: 0,
    streaming: true,
    callbacks: [handlers],
  });

  const tools = [...climateTools, new SerpAPI(), new Calculator()];

  const agentExecutor = await initializeAgent(model, tools);

  const messages = (body.messages ?? []).filter(
    (message: VercelChatMessage) =>
      message.role === "user" || message.role === "assistant"
  );

  const previousMessages = toLangChainMessages(messages.slice(0, -1));
  const currentMessageContent = messages[messages.length - 1].content;

  agentExecutor
    .invoke({
      input: currentMessageContent,
      chat_history: previousMessages,
    })
    .catch((e: any) => {
      console.error(e);
      handlers.handleLLMError(e);
    });

  return new StreamingTextResponse(stream);
}

