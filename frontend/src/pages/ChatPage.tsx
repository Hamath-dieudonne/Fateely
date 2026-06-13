import ChatInterface from "../components/ChatInterface";

export default function ChatPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-white">Assistant IA</h1>
        <p className="text-white/40 text-sm mt-1">
          Posez des questions — les réponses citent vos documents sauvegardés.
        </p>
      </div>
      <div className="flex-1 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden min-h-0 flex flex-col">
        <ChatInterface />
      </div>
    </div>
  );
}
