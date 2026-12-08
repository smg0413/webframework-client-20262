"use client"

import { ChatResponse, ChatRoomResponse } from "@/types/chat"
import { Client } from "@stomp/stompjs"
import { useEffect, useRef, useState } from "react"
import { ChatMessage } from "./chatMessage"
import { Input } from "../ui/input"
import { Button } from "../ui/button"
import { useQuery } from "@tanstack/react-query"
import { getChatMessages } from "@/lib/api/chat-rooms"
import { DrawLine } from "@/lib/canvas"
import { DrawingEvent, GameEvent } from "@/types/game"
import DrawingBoard from "../game/DrawingBoard"
import { getGame } from "@/lib/api/game"
import GamePanel from "../game/GamePanel"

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

    const [ lines, setLines ] = useState<DrawLine[]>([])

    const history = useQuery({
        queryKey: ["chat-messages", myId, room.id],
        queryFn: ({ signal }) => getChatMessages(accessToken, room.id, signal),
        enabled: false,
        retry: false
    })

    const game = useQuery({
        queryKey: ["game", myId, room.id],
        queryFn: ({ signal }) => getGame(accessToken, room.id, signal),
        retry: false
    })

    const { refetch: loadHistory } = history
    const { refetch: loadGame } = game
    // const loadGame = game.refetch

    const canDraw = game.isSuccess && game.data.playing && game.data.drawerId === myId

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

                client.subscribe(`/topic/chat/rooms/${room.id}/drawing`, (frame) => {
                    if (clientRef.current !==client) return

                    const event: DrawingEvent = JSON.parse(frame.body)

                    if (event.type === "DRAW") {
                        setLines(pre => [...pre , event.line])
                    } else if (event.type === "CLEAR") {
                        setLines([])
                    }
                })

                 client.subscribe(`/topic/chat/rooms/${room.id}/game`, (frame) => {
                    if (clientRef.current !==client) return

                    const event: GameEvent = JSON.parse(frame.body)

                    if (event.type === "STARTED" || event.type === "FINISHED") {
                        loadGame()
                    } 
                })

                //  구독 요청을 보낸 뒤 최근 메세지 조회
                loadHistory()
            },
            onStompError: (frame) => {
               // console.error(frame.headers["message"], frame.body)
            },
            onWebSocketClose: (event) => {
               // console.error('websocket 오류', event)
            },
        })

        clientRef.current = client

        client.activate()

        return () => {
            clientRef.current = null
            void client.deactivate()    
        }
    }, [ room.id, accessToken, loadHistory, loadGame ])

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

  // 선 하나 보내기
    function sendLine(line: DrawLine) {
        const client = clientRef.current

        if (!client?.connected || !canDraw) {
            return
        }

        client.publish({                                          
            destination: `/app/chat/rooms/${room.id}/draw`,       
            headers: {
                "content-type": "application/json",
            },
            body: JSON.stringify(line)                            
        })
    }

    // 그림 전체 지우기
    function clearLine() {                                        
        const client = clientRef.current
        if (!client?.connected || !canDraw) {
            return
        }

        client.publish({                                          
            destination: `/app/chat/rooms/${room.id}/clear`,      
            headers: {
                "content-type": "application/json",
            },
            body: "{}"
        })
    }



    return (
        <div className="space-y-4">
            <h1 className="text-2xl font-bold"> {room.name} </h1>
            
            {game.isSuccess && <GamePanel roomId={room.id} myId={myId} accessToken={accessToken} game={game.data}></GamePanel>}
            <DrawingBoard lines={lines} onDraw={sendLine} onClear={clearLine} canDraw={canDraw}>

            </DrawingBoard>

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