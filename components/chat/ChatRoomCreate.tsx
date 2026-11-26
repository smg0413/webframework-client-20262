"use client"

import { useAuthStore } from "@/providers/auth-store-providers"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChatRoomCreateRequest } from "@/types/chat"
import { createChatRoom } from "@/lib/api/chat-rooms"
import { Plus } from "lucide-react"

// 채팅방 만드는 버튼

export default function ChatRoomCreate() {
    const accessToken = useAuthStore(state => state.accessToken)
    const queryClient = useQueryClient()

    const [ open, setOpen ] = useState(false)
    const [ name, setName ] = useState("")
    const [ description, setDescription ] = useState("")
    const [ password, setPassword ] = useState("")

    const mutation = useMutation({
        mutationFn: (request: ChatRoomCreateRequest) => {
            if (!accessToken) {
                throw new Error("로그인이 필요합니다.")
            }

            return createChatRoom(accessToken, request)
        },
        onSuccess:  () => {
            // queryKey : ["chat-rooms"],
            // 방 목록을 최신화

            queryClient.invalidateQueries({
                queryKey: ["chat-rooms"]
            })

            // 방만들기 입력값 초기화
            setName("")
            setDescription("")
            setPassword("")

            // 다이알로그 닫기
            setOpen(false)
        }

    })

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => {
            // 방만들기 api 요청 중에 다이알로그 닫기 방지
            if (mutation.isPending) {
                return
            }

            // 열릴 때, mutation 초기화
            if (nextOpen) {
                mutation.reset()
            }

            setOpen(nextOpen)
        }}>
            <DialogTrigger render={<Button className="w-full"> 방만들기  <Plus></Plus></Button>} />

            <DialogContent>
                <form className="space-y-4"
                    onSubmit={(event)=> {
                        event.preventDefault()

                        if (!name.trim()) {
                            alert("채팅방 이름을 적어주세요.")
                            return
                        }

                        if (mutation.isPending ){
                            return
                        }

                        mutation.mutate({
                            name: name.trim(),
                            description: description.trim(),
                            password: password || null
                        })
                    }}
                >
                    <DialogHeader>
                        <DialogTitle> 채팅방 만들기 </DialogTitle>  
                        <DialogDescription> 당신의 채팅방을 만들어보세요. </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-1">
                        <label htmlFor="room-name" className="flex gap-1 font-semibold">
                            방 이름 
                            <div className="text-red-600"> * </div>
                        </label>
                        <Input id="room-name" value={name} onChange={e => setName(e.target.value)} maxLength={100} required/>
                    </div>
                    
                    <div className="space-y-1">
                        <label htmlFor="room-description" className="font-semibold"> 설명 </label>
                        <Input id="room-description" value={description} onChange={e => setDescription(e.target.value)} maxLength={200}/>
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="room-password" className="font-semibold"> 비밀번호 </label>
                        <Input id="room-password" type="password" value={password} onChange={e => setPassword(e.target.value)} maxLength={64}/>
                    </div>

                    <DialogFooter>
                        <DialogClose render={<Button variant="outline" disabled={mutation.isPending}></Button>}> 취소 </DialogClose>
                        <Button type="submit" disabled={mutation.isPending || !name.trim()}>
                            만들기
                        </Button>
                    </DialogFooter>
                </form>

            </DialogContent>
        </Dialog>
    )


}

