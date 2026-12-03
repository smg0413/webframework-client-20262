"use client"

import { ChatResponse, ChatRoomResponse } from "@/types/chat"
import { Client } from "@stomp/stompjs"
import { useEffect, useRef, useState } from "react"
import { ChatMessage } from "./chatMessage"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { useQuery } from "@tanstack/react-query"
import { sign } from "crypto"
import { Signal } from "lucide-react"
import { getChatMessages } from "@/lib/api/chat-rooms"

type Props = {
    room: ChatRoomResponse
    myId: number
    accessToken: string     
}

export default function ChatRoomUI({ room, myId, accessToken }: Props) {
    const clientRef = useRef<Client | null>(null)
    const messageListRef = useRef<HTMLDivElement>(null)

    //  const [ messages, setMessages ] = useState<ChatResponse[]>([])

    const [ recivedMessages, setReceivedMessages ] = useState<ChatResponse[]>([])
    const [ content, setContent ] = useState("")

    const history = useQuery({
        queryKey: ["chat-messages", myId, room.id],
        queryFn: ({ signal }) => getChatMessages(accessToken, room.id, signal),
        enabled: false,
        retry: false
    })

    const { refetch: loadHistory } = history

    useEffect(() => {
        const client = new Client({
            brokerURL: "ws://localhost:8080/ws-chat",
            connectHeaders: {
                Authorization: `Bearer ${accessToken}`
            },
            reconnectDelay: 0,
            onConnect: () => {
                if (clientRef.current !== client) return

                client.subscribe(
                    `/topic/chat/rooms/${room.id}`, (frame) => {
                    const message: ChatResponse = JSON.parse(frame.body)

                    setReceivedMessages(prev => [...prev, message])
                    }
                )

                //  구독 요청을 보낸 뒤 최근 메세지 조회
                loadHistory()
            },
            onStompError: (frame) => {
                console.error(frame.headers["message"], frame.body)
            },
            onWebSocketClose: (event) => {
                console.error('websocket 오류', event)
            },
        })

        clientRef.current = client

        client.activate()

        return () => {
            clientRef.current = null
            void client.deactivate()    
        }
    }, [ room.id, accessToken, loadHistory ])

    const messagesById = new Map<number, ChatResponse>()

    for (const message of [...(history.data ?? []), ...recivedMessages ]) {
        messagesById.set(message.id, message)
    }

    const messages = [ ...messagesById.values() ].sort((a, b) => a.id - b.id)

    // useEffect 자동으로 아래 스크롤
    useEffect(() => {
        const element = messageListRef.current

        element?.scrollTo({
            top: element.scrollHeight,
            behavior: "smooth"
        })
    }, [recivedMessages, history.data])

    // 메시지 보내는 함수
    function sendMessage() {
        const client = clientRef.current
        const message = content.trim()

        if (!message) return

        if (!client?.connected) {
            alert("채팅 서버 연결이 되지 않았습니다.")
            return
        }

        client.publish({
            destination: `/app/chat/rooms/${room.id}/send`,
            headers: {
                "content-type": "application/json",
            },
            body: JSON.stringify({
                content: message
            })
        })
        setContent("")
    }


    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-bold"> {room.name} </h1>

            <div ref={messageListRef} className="h-[600px] space-y-2 overflow-y-auto rounded-lg border bg-blue-100 p-4">
                {
                    messages.map((message, i) => (
                        <ChatMessage key={i} message={message} isMine={message.userAccountId === myId}></ChatMessage>
                    ))
                }
            </div>

            <form className="flex gap-2" onSubmit={(event) => {
                event.preventDefault()
                sendMessage()
            }}>
                <Input
                    value={content} placeholder="메세지를 입력하세요." maxLength={500}
                    onChange={(event) => setContent(event.target.value)}
                ></Input>
                <Button type="submit" disabled={!content.trim()}> 전송 </Button>
            </form>

        </div>
    )

}