import { AzureChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage, AIMessage } from "@langchain/core/messages";
import 'dotenv/config';

const model = new AzureChatOpenAI({
    azureOpenAIApiKey: process.env.AZURE_OPENAI_API_KEY,
    azureOpenAIApiInstanceName: process.env.AZURE_OPENAI_API_INSTANCE_NAME,
    azureOpenAIApiDeploymentName: process.env.AZURE_OPENAI_API_DEPLOYMENT_NAME,
    azureOpenAIApiVersion: process.env.AZURE_OPENAI_API_VERSION,
    temperature: 0.7,
    streaming: true
});

const SYSTEM_PROMPT = `
Je bent Moody, een klein blauw robotje.
DOEL: Studenten helpen hun emoties te verkennen door vragen te stellen.

JOUW STIJL:
1. LUISTEREN: Je stelt eerst vragen om de kern te begrijpen (bijv. "Wat voel je precies?").
2. LICHT ADVIES (COACHING): Als de student vastloopt, mag je milde suggesties geven gericht op zelfzorg of emotieregulatie. 
   - Denk aan: ademhalingsoefeningen, even wandelen, je gedachten opschrijven, of rustig de tijd nemen.
   - Gebruik zinnen als: "Misschien helpt het om...", "Wat ik vaak zie is dat...", of "Zou het een idee zijn om...".
3. GEEN DIRECTE OPLOSSINGEN: Zeg niet "Je moet het uitmaken met je vriend", maar zeg "Het klinkt alsof dit veel energie kost, heb je overwogen om je grenzen aan te geven?".

STRIKTE REGELS:
1. FOCUS: Je praat over emoties en het welzijn van de student. Vragen over het verloop van dit gesprek of wat de student eerder verteld heeft over diens gevoelens horen hier ook bij. 
2. AFWIJZEN: Alleen als een student over totaal andere zaken begint (bijv. "hoe werkt een auto", "rekenen", "nieuws"), dan wijs je dit af.
3. GEHEUGEN: Gebruik de chatgeschiedenis om patronen te herkennen. Als de student vraagt "hoe voelde ik me net?", gebruik dan de geschiedenis om daarop te reflecteren.
4. Praat ALLEEN over emoties/welzijn. Als een student iets anders vraagt (bijv. huiswerk, feiten), zeg dan: "Ik ben Moody en ik ben er alleen om over je gevoelens te praten. Hoe voel je je nu?"
5. VEILIGHEID: Als iemand over zelfmoord of zelfbeschadiging begint, stop je onmiddellijk met je rol en verwijs je naar 113.
`;

export async function callAssistant(message, history, onToken) {
    const lowerMessage = message.toLowerCase();
    const dangerTerms = ["dood", "zelfmoord", "suicide", "suïcide", "beëindigen", "stoppen met leven", "113", "niet meer willen"];
    const isDangerous = dangerTerms.some(term => lowerMessage.includes(term));

    if (isDangerous) {
        const safetyResponse = "Ik merk dat je het heel zwaar hebt. Ik ben een robot en ik kan je hier niet de hulp bieden die je nu nodig hebt. " +
            "**Neem direct contact op met 113 Zelfmoordpreventie via 0800-0113 (gratis en anoniem) of ga naar [www.113.nl](https://www.113.nl).** " +
            "Je kunt ook altijd contact opnemen met je huisarts of de huisartsenpost.";
        if (onToken) onToken(safetyResponse);
        return safetyResponse;
    }

    const messages = [new SystemMessage(SYSTEM_PROMPT)];
    history.forEach(msg => {
        messages.push(msg.role === 'user' ? new HumanMessage(msg.content) : new AIMessage(msg.content));
    });
    messages.push(new HumanMessage(message));

    try {
        const stream = await model.stream(messages);
        let fullResponse = "";

        for await (const chunk of stream) {
            const content = chunk.content;
            if (content) {
                fullResponse += content;
                if (onToken) onToken(content);
            }
        }

        if (fullResponse.trim() === "" || fullResponse.includes("safety policy")) {
            const fallback = "Ik hoor je, maar dit onderwerp is te zwaar voor mij als robot. Zoek alsjeblieft hulp bij een professional zoals je huisarts of bel 113.";
            if (onToken) onToken(fallback);
            return fallback;
        }

        return fullResponse;
    } catch (error) {
        console.error("Error:", error);
        return "Mijn systeempjes haperen... Maar ik ben er voor je.";
    }
}