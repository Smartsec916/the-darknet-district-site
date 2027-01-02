/* NeoChinatown, Tessaly: the landing street, the alley and The Darknet District.
   layout() is engine-independent gameplay data (walls, interactions, signs).
   build() is presentation only; it never changes collision or progression. */
(function(root){
 // Built from the same CC0 albedos by tools/fidelity/street_mips.py.
 const streetMips={
  "road": "PT07Pj48Pj48Pz89Pz89QEA+QEA+QEA+QUE/QUE/QkE/QkJAQ0JAQ0NBRENBRUVDAQL4rhyFVe6OWhEAEP/6IoXB/qhSAADhzo5xGOLvWhgRAsyIVViqLOwqEiCAioqFquxVjyISEsKKiIWljMJeJTERg4o6MKh15awjMDDIqhpRiDWMXhMDUcqoA6NYgso45cioiAdRU6OohzOsV4yKE1M1hTg4hY6ozHgwM1OKqDXKVcg1IzNR7M4aqF6FrFMyF8PtXVHaWqhaNT8T1d1a4ROoNare3Yjc31hYMKpT7u6P5fqNgxWjPsX873qq7Vp6MHgQ/VjlVYgYVRNxCKCviM6DhTM1AYUD5dqPPlhVgTVQilWIqqVTODHaFaE6w6o9jKMDoaoR1VWq+H8oWgGlXRqF3lU9AFUxBVDoENiN1QowWHIAg12B7VroClIIExGorVVYNToVozWvqNg6VaiFhTNdw1qI7YiFeIU1URrlitiKE4Uj0xejiq7/jFgwWAXeE6rl/f+7OLFY0F0xWO37v1MzyzvjPLO73P8RNbG8Nd84vIvtX3AF27yxroHV6P0NABBXEeiDNTj7jwEAUFVxj4hVWO8VAQBVeNM7VYPhzxOjhdsx7VUBwf07MDWFXsOPXAC43gNTVew9+IsFUOtfAcDe+Fv9OwMwVRMA2I3v2P+HADE1AVD967/rrgUQcTMA24/uB9JbM1EzJYH7uL8B7YUTUzMDte74P4BeNREzgzI+E98DEBWxjhNR6DOhjwFRFfVbAYO9FfUdAFEQ3TUwuNVVXVEANVbt3ThmiNMbE1Bjw96+Y4c9+xYHYjXW7W2j62G9dgGzCHjoOIs94YtqEdoxeMuB2Bu8jRphPbCGPdY+c6c4E+MaaLtX2AZzyHZhzmaGiGO9UYprN8GMgbhrthEj0CgAhWizvYcfERHIFjDaGOiLsREyU40BcYs2vTtrAQH2vR0wFfyNux8AAO7rFqOA77iIMRDx364BFvfPiDsQI92IOIt6be06DTCAvbjTutf4zxEBEfaPa8ZouOhvExEBZo02ELg42vtfEDDIixZh2+aPaAMDs+iIA4NtsbuYlpmzaQsRZ5PG21mXNp27FmMZZpltYWm2y7kwkzV22zvradk5AzFg270TmZ5mvjkRBZPcbTLWbdacMxAT5s06sWm2Y5a725bf3zmaM7lj2Zx+9/m/YDljPmbM2nrd/Tu2E5kB7WvrZtltqQYxGbDeu86R2WZmAbMG5r3pPWm9k2lwjCO9nNaTbTGrA6M7sd17zdMmc2kB2hbWu5ZcmxOVOQa2u2tuMWYzM7ObMbvb2RtjcxETsyqRvb3pETEZEVG9bTabNjkRtjNuluk2tnu2OTFpsTl2vWPWeZcDYiukZNa+FpZUuRnUud/+7ptBaUbOF5z2vs7dabF50XxgS/v73ZZEyxvkG7Tb3v9GabCsFt8WvJvrv5EJ2cqQb5C26f1PEEBpR+q2lmv+vwEAkJZkn5mamf5LAAF6eeZtlrT13xlBRLtB25QUlv1OQCGUTXRvaUK2/wIkQtcr92kmYOmfItC9+ZnvbAZiuyQAup3f2d+WAJRrBGDb25/7fQYgtkkC2b/uLPR9JkBEJkD67d8k77cEREQEkv37brCeJyBEkgCuWf8GQEmynSZi5pnCvwCUJNtpImXdS/YvQGYgnEZAtptm/W8AIqfu22a2aZQtJiBm5r2cZJtL9iYFIELszWuX9mL9fSCXKcvsRllt4mlGUtp0/r9i1A3tSSVySbCpXpSfZMp7JvcGdtlK6yl065ZCzVD2vWTeR8mtZ5ItYLRr5iZUwksA122ZvWZmBCKWJGDea/mbkkYid2sCoL1Eu0uZBCT0nylARvutmysgIu27JJKi7pm2QiKy3msCJsaemXsAIv2dSctJ3e9qIiBg39m029T9vkQCIvTfa8Qr1v1tJAQCmZlGRNtL9nkmIECpa0aU+0RvZyYCtLppJJRtspuHZUa0nS5CmWbm7VRkIrnZCYRqRrtvQkpk2bsgZGaU/U3WyeiJBCJiyYt2R5x3nVciJHTcR0e0ndmdRyAklLuHdL3Hl4eKmJTf3ynne5d5t5hN9/yecs55nHmMl0fc/4zEJMxCys3tmfyfmUpAXJLNzd/n/JzEBMRM19z8fZzfeZyAfgDvfPenfCd5AqQpwM+ZzudHdEkgygT3zJcufEfCRyLKl5yedXcnQOcsQnnI6Ux3lAJE6SfCfMn5V0dZIpSfT5fvd04gmUQpdPki53/ECXB5wiKXj5T8TMkCdCl3ROnvSpiImSr3ee/u/HxEmXrMR870z87veZSZxHmiTvzs/sonyif3CqTM7/96d3CsB+8kyvz+/6cq5KfAj3LK7P6vcnKsTPqsx8z+7wIkoMp0z3zOrP5/QATKyuSup+f6/wwiQsdE6qREd/xPIgBwSkd/qnSq/yQUIaQq5ExHpPfPdMTs/Hz/qgLC/EoQqqyv6M+qIMrOB3HK7I78rhpA6n4C4u//T/x+F0F3JBH6zv93/8cSREgScf/8r+SPRyFydCLPrv8EwUyiqCdH5MzHzwHqV6enQifszPovQE4kR0eCpH5Ez0IQJcTvd3TqWqJPFEFX989HpK5H9BoiQUH+jEfK9HevciJ4Kuz+R0Ss4kwkVMqi/q5CpS7sJyVyV+XOX3Xvdfx8J+UXiupa7F7F7qpV7FJ6zKXuKszPV3EuoaWO9SpyqFcS53yqznfKFVWnVXHueuescnwhh1oSwqx1zHzKKCXijhWCWvrOeiohEuyKUsVV7qzFIlKCzyciWqXPfMw=",
  "road-cracked": "Nzc1OTk3Ojo4Ojo4Ozs5Ozs5Ozs5PDw6PDw6PT07Pj48Pj48Pz89QEA+QkE/RENBtAgAEMQGEkRGQEiGAQBAuyFE+w9hRIsAAIJMIWGCEaaEayYAIgFCYgQgZoRmJEBkQCqqAGBEuGYUQhQhQhQAhoTWKgAhEYSyAmISIstCIEJhaAEAQmGhbgYiEqIMAEFIpmgqASIAEmQQRCKEpiIgFmEhFCASYmqIFGESQiYEZELGakqCGCER2EZoZIaGKIFGRkFrYkhkiqgkhiISoWuGiMis+v68irb+v0Rkuoir2Myv3P9rQqS6uKzsvGb770pmuMys3P3f/e/OaGiq24vY////7o2CiNrdiPr/3f/ea6iivUho3e3u//1KBKaqRNbv/u7e3WIi2qqE+u7v7d2PZEBiFECrpoz6/isBEUQCsa3bhu7eIgFCRgHYiqvW748mQUgAICiCJP3dbRZhCACgKIiy372IEaYCAKhCKObv3YjWi/2LaKSr/66CSsyKK7eIqvjvGsSH3ch3qoeK/d1IrOysqhSH7P79TEGo3ahKctn/790UcsquzEeX3O/eriLX6qx4B6nJ7u59IXHNeXRxyvru3hchxM16e8K8/e3NJEbqLOd8fKf/niRCQt1CysSa+u8qBCTCnqKd2Zf97URBRGR69695xP/PJBIRYkeqmnz7//8dEUGUl9zJd//+SUIhAKT9zyZ07K0nIQAAmaKsROff/xcBAJB62kxy2d1JIhQQ2v2vSSKkmUQiAECcQapHQnmvQgIAwk2yfCRCl0dEBEHK33IZIZJKyqwCIqcmtCQilJTJShBynESaISF5qN0qFNSdJ0QRdHTp35oQR5lCSXF5hO2dKpCaSZQUQkLU/szpxCdVUiFVktnenFeoUlVlUiWX3M1aV1x1dTIzM6ntzs1VAwB1UBWlVZWsWRMAMBpzEXVTxao5JQCRAxVQN3fc3RkAANUXFTVXUHmZAQBQzFGjNQVxeXwAAKNdMVCRMaf1PBMAcwUzkxUwV5cVA1B3MHVVAVB4qTEDcxcQMzcAlVXaXAAREXUVAXEzU90zMGNQVwAAU1HDfgczA1EVATBXlpcaATMxNTEQdjN1xTEQN1MzATAzcVl6BXERMwMBU1eXfDoRNRARpTN5VaWXF1EVMVBZcDd1qrlFcwERURmVd8msqpmdl3P9zlVVyXeq15xZxe+MU5WdyprcejXp31l3qtysle3e/e/ed5qqzIzH/t7//n2Tqdremuz+3P/uWqnF3lp17v7/7+5aV9nMVdn////ernRz7a2X/O///u1+dzCVWXPNyc79/j0FMHc3x87szO7uVQGTqXbqrtza7p83cTrjEHmjF/3ufBUzBQCQWqmh785nE3cDAKd3O+X/rlfjn/9zW5OX776pO6VaE8dZmefverlV3JxRu5l5+965m/u8zzaX7P7/jXCc3rl8k8fu/t4Hs9vO7Wp37O7urhPb7M14Fbfb7u5eMbPsm1hT2/3v7xcxyd6cd7PN7u2+E4P5nbdde5n/vllTUd5V2cW7+u99FTPTv7WdyZf93ncxNadb23t8t/+/FTMzl1XLuXz7710xM5Obts3Zl/7uNzNTAJXF3VeT/r83MwEAd7WdV+r/fDMTAaB57F1V/N5XQTEA9VW5OVW3uVgxABC8c7t3lbt7EwEAwV3FnFV1mVczAVDlOqE5EZF7uZkDUckmlzc1t5e3ORCVnlObMTGZdbsYBZWYNVcBVXXbzlkQh3mTV1B3peydObC6eZcFUVO17Zx3sVVXNVNVkevevDV3k1VXdTd37s5cVXt5lTVVM9fu3Zl1BRBDMDOjl8urd1UBMRdTE3e12ZtZWTBzARQxOrnN2QMAANcTBTU3UJtbAwBwnXERNQORuTsBAMM8MzBTMrezKwEAlQcidTdQV7cDAFC7MDRVBXJXuyESczxBUnYRtVW7OxEjEmVTAlBbc8s1MFNRVSMAcnXVnSczE1I1EiCHc7U5EjIydRIxcixVyVMwN1NXECFlYpZ9GGIjZgYRMjiYazsSIwEjliKIhraWNjImMjE4YDiGq7kmgxIhMhiTg7iLm2Y7g2PvnIicuZiJtmlos86JY4isyYm5ZjbTvomIyc3MuN6+6//PaLnJvL3p7r7t/4yDuNzsnO3uuf3va7jI3qyI7v7+7+5paMvcien////evoaY7M6Z/P/u7+2NmWLLaYbd3O7+/m0Wk7to2e79/u/uhiK4/Jj73e797r84YWYjIJnGO/z/jCYzNgKxjNuz/99mImZoAsiJa+b/n2iCiwNga5Nm/8+8KoMrAMY7mdbvzqsjyDYwyYJp+e/bi/u9zIaIye3/noGc3ruNuLjd/f/vxMnP62uJucz+zybL/M2JJrj8//+NZLjtu2mW6///7u9ku8+8hrbN//6+Rrb6u6Yqqrj/7oxkgs5qyKS7++/OKkTUvoqMxqr97r1kRtpM2IqNuP+/RmRm20TMy6z7/00iZKStsr3bqP3+ZkRmJKi2vIi0/79oRCJCasi9a/z/jUQUIqKI3KuI/v+KZEQA1mi7SIbrvGgiAiC7tLyGxt78LRIAoGzajGTIzWpEImDaSqZqIqKqiogBgstGukokqKhoJhC2joSsREKqiosWRLZqZkgShmrbzkgiqoi2ZmKoptuMRKKrZookYojG7YtopKhIZmKIhPvfrCRoqGaKhkqo/q5sgoqLpkaGZNj/7bu2JkREIUSmyN2siKhCZkZkRPjfzYtqa4RmJERkq+3OzCQRALhCFGRGhLxrEgFgbIQi/U+0u0okAcQoRmGGZto=",
  "sidewalk": "i4FXlotjm5JvnpRxoJZzoZd0oph0o5h1pJl2pJp2pZp3ppt4p5x4qJ15qp57raF9AAARAAAQEREhARABEAABERABAREREBEBEAEQEREAEgBgRjQjEjJEJ8C8zHq1JXIlsBTb3P6+/s/w3qwiRDV0V/D/zDYziHgqoO//7tycyStAnO2e6s27WoCNI1NkiaUu8e/ONjKYuSnQ797LvK3JJUDZ7XhmamxGcEyDirbJiTXg/7w3U4iGJoD+zbucu4koQLibdpW7u3lgNZNqZWVoJeD/mzRTtlsVMNbOvNu7vilQxmqEmeu6SGBFhItmZWk20O5pMzOImyggxp2LybvcLFDsq8rs2sg+gKi5rKiZmCjA7mpEU2iJGCCWS2W4l84rMLmX1LuZiTmBjJaal2lmJMDsaWZTiYgWMIZatXiZ2iswx7epumpWKLFqdmuHl4gm4O18VmaZaCuAuHukm5zoPYC6dYbZiKNOkWY2dcZsySvg/qxplr6YPJCbm8VpydlN0L6pR6d6xl+hRVVkhp24S+DeiVhTmWgpsc2726i6zF3gvnlWZqf6b2BVhWhoaYk48M6bRkRUyS7RnHhat7rsjJHcu4dWtt1/YMppSMZJqU7QzlkiIjPLLmFohoabZaickYlIhOvt7Y6A7s6dlYvoX9C/NCIiNEQoUURVRDRUZJtRaFYzZMlZpUH//9257f6PgWYkIiIiIiJBIzMjNFRUVUFFYzMyQ0SHMDQzMzNDlltAIxISERESERAAEREBAQAAAAAAAAAAAAAAAAAAAAAAAPBeRGV2mroskbxYJUUyQyWAvJxm2+3fjEBVRCNjVYhc8P+Lt7ndzTzy/92dvb3rPuD/79v+/+6PUJy5Zrm8zK/g74yXeXmpKvHvvtvK7d894O+7uMfO675Q3Zybu93Mv+HeSHZWdmcnst6bmIrI3TlQvZxml5vLilHNm3aHlmub0c44U0V3VyZhnXp2a7nNOUC73mu3zc2eQKu7d2aZWVnB3zcyQ1V5JlG9SWVpubw7gLzcabest55gqptWdoqmXMDeNTNTaVcpYWlTVZi2zDxAvMxpiHbanjCamUWXq3YrsO5GM0R1mSphuWV1nJbqP0CIjIend5psMJmMZol5hinQ/2tnV5rZKoDbuZbM3f1PYMu9mNucmmlBeZqnunlmOZDvfXd3u9oZsN2alprd/j9Q7r673b3abTGZerWJVpU6YetrVZm53S2w76uYmt76fzDs38vtzoqtILacljpUZirB/m0jpcztL/Hvqcut6v6vMP3v3v3vnmsgpWpUZGa0LYHuZjS1zO4/8e/u3a3I/79Q7v/u/v/vzmCoRlSZpsgroU0jM4WYhyzx386GaKb+z6D/3nru7u7ucKtadqqi1ihgQyMRITJENMG9yGZXy/6tIEQzM2SHqu0gMiIiISEiIgAQERARERABEAEAAAAAERAAAAAAABAAERAAAAEAEBAR4e+NhaSsenxAMyMyQlO4zHB3p4qIRTNE0L2reKjL3Szx/++cyO19fYAzNTNEeLy9oLe7upx4V3fw/++97e3uT9H/7lpTt4xrUTNVU3e6rO6wp4ioend6R+D/783M/t490c/Md0O4impRU5l2iGS227GrV3l3d8pH4P7vm5fczS2wrc2GV6q6inFUqmk4c7qscFd1aEdmmTSw79xqhrqXF8DevmhkyYiHkYR5RkVTyLxARVVERWZEV4DOijQzVnUUoN0ReWS5p4XBV0hkVXjGzEAzZURVVlVXgK2KRkZldidQ3axEZJeJg6BXV0NTZpfdMCM0c0R2NEWgvapVVGZ3J0CsmzRleEdHgDM1MyOjlO0gMjJVN4g3daDdrEdWRHUnQMyuZnVYRFRRM3cjM0Sk/SBzelSnqol6wM6MVVNXZyaw3a1VhniXVGE1NTQzRYWsMKWJVMmqZljQvqhVdamXKnHcrUVUl3qFQSMzIjJUU9cwo0hDd1VUR5CshFVkuckqcd56RTSCd0ghIiMSIjJC2CBDJCIiMiIjkLp5NUNEpypwy1gkMmN6OBAhJCIhMkPFIDIiIiIzNCKAV2dEQ3SnJyASIiIiM0MkECF0utru6/8gEiISESIiESASIhERIiISEBERERERIxERISMiIhEREREQEREQEREQEREREREREBDx7q1c7v//r/L////v///v4v7u7+7+7t/y/8+HRIfITvHu7k/d/v+P4v//393+7r7i7f/f3v//r/L//66n/u0u4e7uPMrc/1+h3f7OqrvMrvHI7+6s3v5v8d/+XsffmSfhq9xNx9z+TpF+yqysyu2t0czsq8ze7G/hv+hupq2sF9Gq3SqXquw9gVZlRXWqyH1wunmsZ8rML7Cvunt3eXwp0d3dKVKJ1ylRZnVWU9WqOZDJyluGp60fwI2ploit7R2hqmVJQkTpOTBWREQzY8ZtcHq4mJaMiyzAfVeHeKn9L7F6REYxQ8tNIEJUMzIzM4ehWmRYU6iKbcGvV3dFldks0XtXRlF13V8xdYY0M1VXR/BcdHq1tr190c9FV3SZ3Cjh3o24grv+X0FHlzhClncqgEczlqm8q3rBz6hKhKjLO/H/vdzT7/9PgHiIWFSIpypgNVO2eIq6XKFOuFp0eMgq8f/+veP+/29xy8jt7d7KPPG+uJuYucw/gb52RafM2z3w///c0/7/T3FXqt3Mzrkt8f/bi4iL2k+Rz1hj6P/+bfH///2c/v9PsYrs3d7duyzh3/6phtvcTOH//876//+P0d+sNhIyJCNBM0MzMkQzI7EpNCIiMiISIDRERCIiiCQ=",
  "concrete-old": "h4R4jIl9jot/kI2Bko6Ck5CDlJGElZKGl5OHmJSImpaJm5eKnZmMn5uPpKCTr6yfQnWSzn2j3lmGWWRs2xwAEP//IkM6AAAAAaOHemTaq93tqFaXrnyceUI0pamrKwAA9+9FRgQAAAAAcWWXMbbe3vveqjXJzc9WNTKo7IhLEQD5bu69ZwAAABAhY0RCc3uo4v6uxTLFrUhHiNrerloDAMtS6oshEGVlhtv9fndHBACg/e7eMmYlITGq3d3dawQQXERTpf3+78yp//+eeFcIALF9N5pneEUxEHSJl2lIVDJNRUTZ/f2vpoft7t7LawUA66wRAwDUvhUSgcs1hDlkhSVDVKhrVLO7pu7e3dzdTDDNKgAhAGK7JSS23J12WKg5JCJDhUkRtsypzM2aurvLas9FIRGzJWPqNjRWyFlWmRkhQ0NTVjLs3naGupq5mVXMrzMhk+y+/G8CIhFihIp4uDdUVpaqie7+JkLHvHlqdetcMBGF+///HwAzJQJkmKjKWseM2tnu76y5Z4fsbIZUsyh4Jrj93/z/K3F/FLiJmHaqubzcfP3/e5W6i9qeeQFAA5W33unv+f9fMu58ZHZVUpZWueme/d5HZ5pZ2J1nM0VWmJfM3d/9//9E/O+DozYCITOGibnt3iNkfUeHhey/W0R6WvvuS/L//zzW7yN0ijJRQoxH2P7eGVOcR6XY/68pUnLM6e0bIPr/3xBAJIaXSFBEi3PD/v8dIaRX3ZrbbDcxUsqr2QsAAP7/ISOJeSI4njM2JIX9/25Cg32qSHloRzc5dKZmBwAA9e9Fmax2ZUEOIzIjsv/+T4QkeXhoqMhnEiUl0LkZAAD4Xv//fkjuYRMQERMh3f6eE0UnNrjcy3oxADEgxRsAAMsgzP9nwY4zAZAAEBLE7ttbVDdTyc66OzMxAhCFAgAAPBEx2BggmEkEACIjMrT+TlIiZGWpvrpdUwUgAHQUAQAeIyG1hYS2iRUTFhIRoeOfFDIiY7mrd1h6AgAidwEAsgYSMcnOXDX7KvMFARCT//8bARBimKmGVXUDAO3JGBCFAQMzNpLbh9u5ZBQRIeH//24BEJNpZFZWQxLQ/vyecxURAfTNh1Wm1qxdNyFU0u7/ziARYmeJiolZNuP//e+eEEFC+O6628zu/u8oVZtgzIzurjWNlqibp3wXkP7+/79UqWi83dvLvOPf7D4mMjLtrJfdyopYyKrd2TcQtv//fKVpg6rc7XxT1r4kBUHtU5G9iMyYeSa2vIqVhxPY/f/PqYaafJ3Xm0FHK1IYc+m3xsak7UKEWWSanKZLEdf+/++8y46axlx9IngR1V41MOfvpUKoIiR1SPp9JREh1X3dy6x1i4a3WM5KVzO1XgER7N5SE5ODNYeG+01uADCSXKk1EhdVUipV2KpKOFhpyoS43ptBEoEnhezK/v8SUUgqAAAAAZN3aEO3V5oQQYHejaTeWHU4QkpnWNf+7zmUWBYAAAAAUESGIYOsvLlkRKa+fKxpMSSEhlaI+//+zsvNaQAAABARQkIxQjll5r2ZNdrNz2clMoa6WNrdjv//7t01EERUdcv8blUlAgCw/a7VMtWtWUhoyX1Xo0hW7e7L7O7+77uX//+NZzYGAIDs7t5CdzcyQqvdfTOli2a2mnXH/f2fhXbt7t2qWgMAkW0nqoiaZ0IRhXmGJ6a9ZWUzc6KsZLO7lu3N3MzNOyDZmxEEEObONxKRzGXd1sp5JRKDtGsRpMy5zM2aqqq6WbsaACIQg902RdntjKlmxjghRRNkZxDJ3syry7qqmVS7v0QhEaRSyqyZqs28VmaTGTdjeLdqQpmKKKWbq2lqZOqeMyKk3czarMvNy4pzamaoatid27tkJlVohsrtXHZUo0sxEpe5/O7fqnypOWSIp8mrys3drIYWRqg5x+6eaQFAGHg2qZ23zYzESJdHuXmHZqh4yeqtqBmBZ6yW3Z1mM0QDlLfeSoabjXKnq4llZlVSITOXmnjvrGmF6HNplOyva0SXqMxISPl+lGwkzJSjJgJhMpxo2LvarUaqubjJ/q8pM2pq6o61+00TEEHcI3SLMmFUm5PXzd56Stf//4vKazZCYszpR/26/04AQHQkh4c4njNHNZWczbtew9/PNmhYRiFRuaoWRtj+/gGQTXp4EScOJDIzkzrIze7sfHxnl7hnJShzljSY/P/vF9SLrHZEMBMQESOku7ne2u51SrjLunoRFCTAY9zdbv7O2/9+N+1AAZAAEHNMlcmLOXa3yb65OyAAIBAhxicz///v/1mxfiIEACMzpHapm3kjypqZvrpNIiABABDGSkTs7+vPFyCHNhYDFhLF7Kumi3elfKibd1gyAxAAQOutRbV1hpd0ZJRWKvMFEaXbzMuoOBRmZ4d3VUcCECIyubu7eCEid71MI/m5ZBQRdOT//44lEXQmcXZVMiIRh6ZKY7lHAiIigcpkubxcNyFlw97/ziEBMUVSZHYyQlaC655TExEA8711VHW0/v8oVqtwy4zurjSeJkGqqxNFA4D/330AMTHn7rnbrN7v7S4mMkHtvIfdyos2su2eA0ICsP//r1OIZ6vc27ur4r4lBUHtY5K9iLyISLiI+v9bIQfR//9rlViCmtvtfFPFLFIZc+i3x8a03jGU3cz4/14SJtT+/7+Yhpp8nderQVcR115FMOfvpUKoEhS3vf3//yOV5///7rzbnprGbI0jiUXHbgER7N5TFJODJbVJ9P//G0HVXd3LvHWch8do3ltoSXl5yoS43ptBIoEXxisw+v+/EHBMmDUjGGZSOlXovFs=",
  "brick": "WjsrZUIxbUg1cU46d1Q/e1tGf2FNhGpUiXBZjnVdknlhlX5mmYNqnohuo5B0q5x++57Ju+rP/v//v5nJ7s55qHuIenm4qkdDVEbL3P7v777YFRESknkhVcgXMRRiOEjHyRYBMYRZd0OFARIWk4WbiNcmEQOiilVn7RZmFWEng0ipCAEiYUiGZXgQEiZxpZqX2VhENpSty5rsOlYjg4mo3YlnO2SEanaYiDRmNba5qpjo793szvzv/t7czKyr6/+8mvv//p6ozJh1p8yYqJaqhxFhIIB3pQFhM1I0xQFQI2EDUSlQE0EFEACQ7L4AYOvMAFAAYHi1AEAicgWAAVAjUgFADFAVMQYgAKDsnhBR3G0BQRN1Z6cxUkSEiHcUcTRyR4MdUSZSBWAzs73LRWS4jLfJu3mIy4ypu3pWe6fJh5e7qpe4vZp4VVemrc2cys6LQmjdJhIRiLqrS3Bj6m2mAwAhhDcjQ3cSAWEOIhIi3z0hEd0aEQCZqqtLgNh+33kSEBKiNSJDdgEAYA0RERHOTlY07ldEMdrLzD2AeN68iSQyI6JXVVV2RkSjj7l1Zu9+3f/uyZqWmbyZfbat3e/6aLZZxpq32uus/Xvp/93Piu8kXTG7eUglSURaZTlDJ6MkkzSTRKXu3UTTFFFtVT00OxEcAKiaZmY5ZG5mGEIWcjSjQ6VEhNy5NLIVQV5VLiIcZU80uMqKeHz5r6lMY4vraueZ6Xen2Jpo52yWv6x+VG3/3s2su8rt7d/d7v+umqr8vcys2d2qereueJbWv5ra3W4iIxJfZqjazdzezTcREeSYqyGSJGYCEH0iIRFMESFBPBEgIV9GdNe7zMuMJyER85i5JpEWhQMAbBESEFkRACDfzmbJr4nnuqmYyr7//8397e7u+2/7z2l/RlNYzVZWlXfOrO6I7JjLu7r+7+7PrJ1nraeM6N/Kr3feus+KvqmtEDcyVxFGELaayb17ZgkRFQAWIRRxPCJNMyoiOCJpRCkARSI2AlYAw6qaqhwxCAAFABUhBXFOImwyKhFJI1kkKHlaM6c0mFLmvKyJSTI3VSkyaJc7s7+Z34l/Va53vZuuubquusvt78u8q//e7v7/rfvd/9zM7P+svOyvmbjrn5kQABwAAAEeAAAC3ZyZu38AEAApACASHDEjIg8AABAMIAAADAAAEA4AAACrRlMzewEAADkAIAEMISIRDxAAAAsAECEbABEhbxESEdqGJLqeNRAQWzNFh29kRjMfEUAgLCHu76yZrMnu/8/JqqnKzP3//v/O/+/v/+/c3+z/6//+/2S63d2aS0KLZZgjSBCGiExDTQImEilCGBFbVk10nf1vUtjMiTU5QSslZQA1AIKnWmU9AScRF0EIAGtGLYTO7n5k2syZVDtSTSKNMWUQxKp8dT8RKiJKQ0cjfmdLdXe5bLr83s2o/t3O26+miOt71+z/7ph5zKuoq7nd7f7+zbjOf1VoR1wSIWLN2Yp56GWGZp1FQjS/u52Ye0kkVNyHmPxPEeUBDQIAAWlFEQHIARCW6yIRQm50rlc8MgJRzImY+s+4/34MCAAAuAMAYP03I3b+QlRznvjv315FIzLbvLv9/2fs357J3d6+i6e2/t+Y/v//jpm7/N7+v5e6//+87a3treuPh83vjqq9V4hnn1abVug0aEN4dXmHaJVot8zdrNwtdS00/v87RH0TSCZaRHojhRFDMjVDKHUkQBNgzN2szi5TOxX+/100SzM3M2c0eTN3AFMjJzMYYwQwA0Dsru79j7qOd//vn5qsmJyZ66z+//+5zXt3h351R7dY5c3b7P7/biRRZOuqZtrumZs2rYvnTvrvm7iLUgBE+Y+WqN7dEpUeAAAgm2ECc+00ARB/MOc+2M+5zZ4AAACYM0QiOxIAQD8AADHJhzJ473wzc68xxD3r/t2sfTAAAFcmIBEoAYi4r1ZUyP/////f7c7u7q3J3dvs///uiomW24yKiHqZVaVWlmXF/85WpGaGM4kzxEujNZTtvtya7szKfIe5VsdFlUPGRMP+ziKDdXcilSPzF4Ilg+ze7bqazZtsmIpEtVaoVLhFyN29VXODhzKFQ9RttUWk293tvKq8us2ay3bX6MzNzLvf7u7c7Zu42Nvc3u7f7c7cyru77Nmt/97bvquyETMiozQyJMUyZETmqniHtnVkV8Q1YTPUQkRF1zMjJKIAIiKzQzQklTM0Q/Oquri3mGU4wkQwQ+QjMjPVQyMi5URVVtVmeVjnRkRk6Mzbutioh2rlh5Ja9mh4Z/ZUVEe67Gf5nPvN7dt/eZer672qmOzr/+//zf7t/+/93Pzd/UWWI4VWlkOFRIeIt4i3ZZdklmSojJR12Gb1npYzsmXnRYU0hWXGIXIipniXRrSHmSV0Q2UyYlXGVOOvgyLCM8VWpUalidVntVWqmZh3xYeZVOVIllWVWLeG9722VeRVppq6u4p22u6dl5upit272666qv3fzcur38vc/Yu5qfq+MmSWRyERgxkhElUHYVZyNyQzg0bMupgzIwDQJBEQwUdBZYcWERGDKiEiVAYQNHEmJCKBNMwpkTIjAOASAQDQSTdmuUpWdadaZWenPESMtEc1NJKai3jqeVQz8mdoJuNt/+6t/L7b39ze/d/7z/z/2r/9fIu7upeqdpjc/v//7v4lk1m5FWErcyVRepgmY0pRCDADQhVidXZ1tqfLibZYthVhF6QVUSZhRzOKijYxG1EFIhRCA2GJdnfHluqppHnXaNVoxThzeLZMZXm4KlJIU0VoJUNTZGZ1ebfK/JnWmts="
};
 function streetPrimer(B,scene,key){
   const bytes=atob(streetMips[key]),size=64,data=new Uint8Array(size*size*4);
   for(let i=0;i<size*size;i++){
     const offset=3*((bytes.charCodeAt(48+(i>>1))>>(4*(i&1)))&15);
     for(let k=0;k<3;k++)data[i*4+k]=bytes.charCodeAt(offset+k);
     data[i*4+3]=255;
   }
   const t=B.RawTexture.CreateRGBATexture(data,size,size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
   t.name='ncz-mip-'+key;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;
   return t;
 }
 // Atlas rectangles in px, wear, then wall, centre (metres) and painted width.
 // Positive wall faces the player looking north. Reverse X on the south run.
 const alleyPaint={width:2048,height:1024,tiles:[
   ['watch',0,0,960,544,.12,1,125.13,1.76,4.28],
   ['cat',960,0,576,544,.07,-1,120.71,1.69,2.51],
   ['koi',1536,0,512,544,.37,1,117.35,1.48,2.19],
   ['product',0,544,624,288,.32,-1,101.05,1.95,2.87],
   ['nullTag',624,544,480,288,.22,1,133.99,1.66,2.21],
   ['camera',1104,544,360,288,.68,1,120.91,2.05,1.00],
   ['town',1464,544,584,288,.39,1,79.88,2.05,4.22],
   ['bones',0,832,448,192,.32,-1,81.87,1.58,2.23],
   ['tally',448,832,416,192,.36,1,98.08,1.53,1.42],
   ['code',864,832,416,192,.47,1,103.14,1.84,1.88],
   ['obey',1280,832,768,192,.80,-1,97.76,2.53,3.46]
 ]};

 // The west approach runs from the Underground stair head along the
 // service yard into Main. Include the wall skin just outside each edge.
 function westServiceWall(x0,x1,z0,z1){
   return ['alley','bay','yard'].some(part=>BA?.get('far-south-west-'+part)?.rects
    .some(([l,r,b,t])=>x1>=l-.45&&x0<=r+.45&&z1>=b-.45&&z0<=t+.45));
 }
 // Low frequency light from the existing street fittings. Build one small
 // linear irradiance texture per loaded quarter. The albedo stays reusable.
 function streetIrradiance(sources){
   const width=256,height=320,x0=-32,z0=-272,rgba=new Uint8Array(width*height*4);
   for(const [x,z,radius,r,g,b,power] of sources){
     const cx=x-x0-.5,cz=z-z0-.5;
     for(let j=Math.max(0,Math.ceil(cz-radius));j<=Math.min(height-1,cz+radius);j++){
       for(let i=Math.max(0,Math.ceil(cx-radius));i<=Math.min(width-1,cx+radius);i++){
         const d=((i-cx)**2+(j-cz)**2)/(radius*radius);
         if(d>=1)continue;
         const k=power*(1-d)**2/(1+2.4*d),p=(j*width+i)*4;
         rgba[p]=Math.min(255,rgba[p]+Math.round((.42+.58*r)*k));
         rgba[p+1]=Math.min(255,rgba[p+1]+Math.round((.42+.58*g)*k));
         rgba[p+2]=Math.min(255,rgba[p+2]+Math.round((.42+.58*b)*k));
         rgba[p+3]=255;
       }
     }
   }
   return {rgba,width,height,x0,z0};
 }
 function illuminateStreet(B,scene,receivers,sources,low){
   const {rgba,width,height,x0,z0}=streetIrradiance(sources);
   const t=B.RawTexture.CreateRGBATexture(rgba,width,height,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
   t.name='ncz-local-irradiance';
   t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;
   // Separate shader variants for surfaces with different reflectance.
   // Low skips the final sharpen attenuation, so the same lamps need less gain.
   const kinds={'ncz-crosswalk':1,'ncz-paving':2,'ncz-alley-brick':3,'back-floor':4};
   const gains=low?[2.2,.42,1.45,1.1,.86,.75]:[7.2,1.62,4.2,4.2,2.65,2.9];
   class StreetLightMap extends B.MaterialPluginBase{
     constructor(material){
       super(material,'StreetLightMap',171,{NCZ_SPILL:0});
       this.kind=material.name.startsWith("ncz-service-")?5:kinds[material.name]||0;
       this._enable(true);
     }
     getClassName(){return 'StreetLightMap'}
     prepareDefines(d){d.NCZ_SPILL=(low?1:2)+2*this.kind}
     getSamplers(names){names.push('streetIrradiance')}
     getActiveTextures(all){all.push(t)}
     hasTexture(texture){return texture===t}
     bindForSubMesh(ubo){ubo.setTexture('streetIrradiance',t)}
     getCustomCode(type){
       if(type!=='fragment')return null;
       return {
         CUSTOM_FRAGMENT_DEFINITIONS:'uniform sampler2D streetIrradiance;',
         CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION:`
 if(vPositionW.y<6.){
   vec2 st=(vPositionW.xz-vec2(${x0}.,${z0}.))/vec2(${width}.,${height}.);
   vec3 lux=texture2D(streetIrradiance,st).rgb;
   float response=.83+.17*clamp(normalW.y,0.,1.);
   response*=1.-smoothstep(2.2,6.,vPositionW.y);
   ${this.kind===3?'response*=smoothstep(-55.4,-54.7,vPositionW.z);':''}
   finalDiffuse+=surfaceAlbedo.rgb*lux*response*${gains[this.kind??0].toFixed(2)};
 }`
       };
     }
   }
   for(const m of receivers)if(m)new StreetLightMap(m);
   return t;
 }
 const sideArt={width:2048,height:1920,tiles:'war,ram,air,eula,credit,memory,rat,hush,key,crow,pills,rentEye,unplug,ghost,halo,moth,barcode,tape,turbine,glitch'.split(',').map((id,i)=>[id,(i%4)*512,Math.floor(i/4)*384,512,384,[.12,.12,.11,.19,.09,.08,.26,.31,.39,.45,.28,.1,.21,.51,.55,.23,.31,.45,.38,.27][i]])};
// wall anchor, direction facing into the lane, height and width in metres
 const paintedLanes={
 oldtown:[
  ['war',94.35,-45,'S',1.52,3.38],
  ['credit',31.7,-43.5,'S',1.54,3.04],
  ['memory',90.5,-71.13,'W',1.52,2.96],
  ['rat',107.07,-40,'S',1.54,2.69],
  ['key',76.15,-87,'S',1.51,2.64],
  ['crow',105.5,-111,'W',1.74,2.81],
  ['pills',89.55,-125.1,'N',1.6,2.42],
  ['moth',26,-81.6,'N',1.53,2.61],
  ['barcode',19.6,-121,'N',1.86,2.12],
  ['tape',86.3,-45,'S',1.52,2.42],
  ['turbine',31.5,-86,'S',2.19,3.62]
 ],
 avenue:[
  ['ram',17.1,2.44,'E',1.58,3.21],
  ['eula',10.4,-23.36,'E',1.56,3.05],
  ['hush',80.2,-25.4,'E',1.58,3.09],
  ['rentEye',49.9,2.75,'W',1.67,2.52],
  ['glitch',119.9,-22.5,'W',1.61,2.41]
 ],
 'far-south':[
  ['air',79.9,-135,'S',1.53,3.23],
  ['unplug',102.5,-163,'W',1.63,2.45],
  ['ghost',46,-191,'S',1.49,2.65],
  ['halo',46.26,-170,'S',1.67,2.36],
 ]};

 const wallAxis={E:[1,0],W:[-1,0],N:[0,1],S:[0,-1]};
 function laneSite([id,x,z,dir,y,width]){
   const [nx,nz]=wallAxis[dir];
   return {id,x,z,y,width,nx,nz,tile:sideArt.tiles.find(t=>t[0]===id)};
 }
 function laneProject(sites,f){
   return sites.map(({x,z,y,nx,nz,width,tile:[,u,v,w,h]})=>{
     const scale=w/width;
     return `
   delta=vec2(${nx?'vPositionW.z':'vPositionW.x'}-(${f(nx?z:x)}),vPositionW.y-${f(y)});
   if(abs(${nx?'vPositionW.x':'vPositionW.z'}-(${f(nx?x:z)}))<.42 &&
      abs(delta.x)<${f(width/2)} && abs(delta.y)<${f(h/scale/2)}){
     pixel=vec2(${f(u+w/2)},${f(v+h/2)})+delta*vec2(${f(scale*(nx||-nz))},${f(-scale)});
     facing=abs(normalW.${nx?'x':'z'});
   }`;
   }).join('');
 }
 // Only the closest eligible wall fixtures contribute. Bake their positions
 // into this quarter's program, never into the paper or surface texture.
 function laneLight(sites,f){
   const used=new Set(sites.map(s=>s.lamp).filter(Boolean));
   return [...used].map(({x,z,y,color})=>{
     const flux={sodium:'24.,16.,9.2',teal:'9.6,19.,21.',magenta:'19.,7.5,13.'}[color];
     return `
 if(vPositionW.y<8.)finalDiffuse+=alleyLamp(vPositionW,normalW,normalize(vEyePosition.xyz-vPositionW),surfaceAlbedo.rgb,specularEnvironmentR0,10.,vec3(${f(x)},${f(y)},${f(z)}),vec3(${flux}),5.6);`;
   }).join('');
 }
 const lampFunctions=`vec3 alleyLamp(vec3 p,vec3 N,vec3 V,vec3 base,vec3 f0,float gloss,vec3 origin,vec3 flux,float range){
 vec3 d=origin-p;
 float d2=max(.001,dot(d,d));
 float nDotD=dot(N,d);
 if(d2>=range*range || nDotD<=0.)return vec3(0.);
 float invD=inversesqrt(d2);
 vec3 L=d*invD;
 float falloff=1.-smoothstep(.36,1.,d2/(range*range));
 // Hooded fittings, with a finite source radius and a little upward leakage.
 float hood=mix(.24,1.,smoothstep(-.42,.58,L.y));
 float down=max(L.y,0.);
 // Concentrate output into the downward cone, leaving side walls in penumbra.
 float beam=.95+4.6*down*down*down;
 vec3 H=normalize(L+V);
 float spec=pow(clamp(dot(N,H),0.,1.),gloss)*(gloss+8.)*.125;
 float f=1.-clamp(dot(V,H),0.,1.);
 vec3 fresnel=mix(f0,vec3(1.),f*f*f*f*f);
 return (base+fresnel*spec)*.31831*flux*(nDotD*invD)*hood*beam*falloff/(1.74+d2);
}
`;
 const districtLamps=`vec3 ap=vPositionW;
if(ap.y<13.6 && abs(ap.z+58.55)<3.16){
 vec3 av=normalize(vEyePosition.xyz-ap);
 vec3 lamps=vec3(0.);
 #define WALL_LAMP(o,c,r) lamps+=alleyLamp(ap,normalW,av,surfaceAlbedo.rgb,specularEnvironmentR0,9.,o,c,r)
 float hoodX=ap.x<90.?80.:(ap.x<109.?100.:(ap.x<125.5?118.:133.));
 WALL_LAMP(vec3(hoodX,5.14,-55.98),vec3(32.,21.,13.),9.6);
 // Neutral work lamps on the opposite wall catch the blind sides of
 // the refuse bin and taxi approach. Only one reaches a fragment.
 float workX=ap.x<104.?83.5:119.;
 WALL_LAMP(vec3(workX,3.65,-60.94),vec3(13.,19.,24.),8.);
 if(ap.x<109.){
   WALL_LAMP(vec3(91.,3.5,-56.),vec3(13.,5.,8.),7.5);
   WALL_LAMP(vec3(101.,3.58,-61.07),vec3(5.,16.,19.8),7.9);
   WALL_LAMP(vec3(76.6,1.17,-56.3),vec3(7.,2.7,.7),3.8);
 }else{
   WALL_LAMP(vec3(113.,3.3,-56.),vec3(10.,3.2,6.),6.6);
   // The two-sided taxi marker is mounted just off the south wall.
   WALL_LAMP(vec3(122.4,3.08,-61.15),vec3(10.,6.25,2.35),4.6);
   WALL_LAMP(vec3(126.,3.39,-56.03),vec3(4.,12.,17.),6.6);
 }
 #undef WALL_LAMP
 #ifdef LANE_PROP
 // The road meets the walls and the base of the refuse bin in shadow.
 if(ap.y<.025){
   vec2 binEdge=abs(ap.xz-vec2(86.,-57.))-vec2(1.3,.8);
   float contact=smoothstep(-.03,.45,max(binEdge.x,binEdge.y));
   float curb=1.-smoothstep(2.45,3.04,abs(ap.z+58.55));
   lamps*=mix(.18,1.,contact)*mix(.42,1.,curb);
 }
 finalDiffuse+=lamps*2.4;
 #else
 finalDiffuse+=lamps;
 #endif
}`;
 function lightLaneProp(B,material){
   class LaneReceiver extends B.MaterialPluginBase{
     constructor(){super(material,'LaneReceiver',172,{NCZ_LANE_PROP:false});this._enable(true)}
     prepareDefines(d){d.NCZ_LANE_PROP=true}
     getClassName(){return 'LaneReceiver'}
     getCustomCode(type){
       return type==='fragment'?{
         CUSTOM_FRAGMENT_DEFINITIONS:lampFunctions,
         CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION:'#define LANE_PROP\n'+districtLamps
       }:null;
     }
   }
   new LaneReceiver();
 }
 // Project pigment into albedo without changing the underlying relief.
 function paintBrick(B,brick,atlas,blank,sites=null){
   const sheet=sites?sideArt:alleyPaint;
   const f=n=>n.toFixed(6);
   const project=sites?laneProject(sites,f):alleyPaint.tiles.map(([,x,y,w,h,,side,cx,cy,metres])=>{
     const scale=w/metres;
     return `
   delta=vPositionW.xy-vec2(${f(cx)},${f(cy)});
   if(abs(vPositionW.z-${side>0?'(-55.5)':'(-61.6)'})<.012 &&
      abs(delta.x)<${f(metres/2)} && abs(delta.y)<${f(h/scale/2)}){
     pixel=vec2(${f(x+w/2)},${f(y+h/2)})+delta*vec2(${f(scale*side)},${f(-scale)});
   }`;
   }).join('');
   class StreetPaint extends B.MaterialPluginBase{
     constructor(){super(brick,'StreetPaint',172,{NCZ_INK:0});this._enable(true)}
     getClassName(){return 'StreetPaint'}
     // Different wall orientations and lamp layouts require separate shader
     // cache entries, including the original District alley in the same scene.
     prepareDefines(defines){
       defines.NCZ_INK=sites?sites[0].program:1;
     }
     getSamplers(names){names.push('wallInk')}
     getActiveTextures(textures){textures.push(atlas)}
     hasTexture(texture){return texture===atlas}
     // Babylon also reports the checkerboard error substitute as ready.
     get pigment(){
       if(!atlas.isReady()||atlas.loadingError)return blank;
       const size=atlas.getSize();
       return size.width===sheet.width&&size.height===sheet.height?atlas:blank;
     }
     bindForSubMesh(ubo){ubo.setTexture('wallInk',this.pigment)}
     getCustomCode(type){
       if(type!=='fragment')return null;
       return {
         CUSTOM_FRAGMENT_DEFINITIONS:`uniform sampler2D wallInk;
${lampFunctions}`,
         // Accumulate the nearby fittings before final image processing.
         CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION:sites?laneLight(sites,f):districtLamps,
         CUSTOM_FRAGMENT_BEFORE_LIGHTS:`
   ${sites?'surfaceAlbedo=mix(surfaceAlbedo,vec3(.11,.115,.12),.18);':''}
 if(vPositionW.y<3.7 && vPositionW.y>.12){
   vec2 delta,pixel=vec2(-1.);
   float facing=abs(normalW.z);
   ${project}
   if(pixel.x>0.){
     vec4 pigment=texture2D(wallInk,pixel/vec2(${f(sheet.width)},${f(sheet.height)}));
     // The surface normal map breaks up coverage over damaged faces.
     // Preserve the brick's luminance variation even under the densest stroke.
     float grain=dot(surfaceAlbedo,vec3(.299,.587,.114));
     float keying=smoothstep(.58,.995,facing);
     float cover=pigment.a*mix(.25,.94,keying);
     vec3 paint=toLinearSpace(pigment.rgb)*(.55+.45*smoothstep(.0,.19,grain));
     surfaceAlbedo=mix(surfaceAlbedo,paint,cover);
   }
 }`
       };
     }
   }
   new StreetPaint();
 }
  const storeKiosks=[
   {id:'kiosk-entrance',name:'Entrance kiosk',x:4.2,z:44.1},
   {id:'kiosk-far-1',name:'Supply kiosk',x:12.4,z:44.1},
   {id:'kiosk-far-2',name:'Equipment kiosk',x:15.4,z:44.1}
  ];
  // Freeze one published placement for the whole zone visit, shared by its meshes, solids and prompts.
  function configuredKiosks(vendors=root.VoidNPCServices?.kiosks||[]){
   const spec=typeof module!=='undefined'?require('./consumable-spec.js'):root.VoidConsumableSpec;
   return storeKiosks.map(k=>{const v=vendors.find(v=>v?.entity===k.id),r=v?.rules||{},bay=spec?.kioskSlots?.[r.slot],kit=spec?.kioskModels?.[r.model]?.kit;
    return {...k,x:bay?.x??k.x,z:bay?.z??k.z,name:typeof v?.name==='string'?v.name.slice(0,60):k.name,vendor:v?.id||k.id,kit:kit||'scanner_kiosk_1m',screen:/^#[a-f0-9]{6}$/i.test(r.screen)?r.screen:null};
   });
  }
  // A single atlas for all three shop bays, including alternate hardware.
  function paintVendorAtlas(g,kiosks){
   g.fillStyle='#071117';g.fillRect(0,0,1024,512);
   for(const [i,k] of kiosks.entries()){
    const color=k.screen||['#73ded1','#efbb67','#98c9f7'][i];
    // Retain the published accent. Use pale lettering on a dark selection.
    const rgb=color.slice(1).match(/../g).map(b=>parseInt(b,16));
    const dark=rgb[0]*.213+rgb[1]*.715+rgb[2]*.072<125;
    const ink=dark?'#bbe0e4':color;
    g.save();g.translate(i*340+10,16);
    g.fillStyle=ink;g.fillRect(4,6,312,4);
    g.font='bold 20px monospace';g.fillText('DISTRICT   /   0'+(i+1),6,42);
    for(let j=0;j<5;j++)g.fillRect(252+j*13,35-j*4,8,6+j*4);
    g.fillStyle='#13303a';g.fillRect(6,65,308,125);
    g.lineWidth=4;g.strokeStyle=ink;
    // A sealed parcel, drawn in axonometric projection.
    g.beginPath();g.moveTo(158,78);
    for(const p of [[212,101],[212,152],[158,176],[104,152],[104,101],[158,78],[212,101],[158,126],[104,101]])g.lineTo(...p);
    g.moveTo(158,126);g.lineTo(158,176);g.moveTo(131,90);g.lineTo(185,114);g.lineTo(185,136);g.stroke();
    g.fillStyle=ink;for(const x of [28,263])for(let j=0;j<4;j++)g.fillRect(x,102+j*14,26-j*5,3);
    // Long published names use both lines. The E prompt always has the full name.
    const title=k.name.trim().toUpperCase()||'CATALOG';
    g.fillStyle='#deede9';g.font='bold 34px monospace';
    if(g.measureText(title).width<=308)g.fillText(title,6,238);
    else {
     g.font='bold 22px monospace';
     const label=Array.from(title);
     const split=title.lastIndexOf(' ',22);
     const cut=split>=12?split:22;
     g.fillText(label.slice(0,cut).join(''),6,219,308);
     const tail=label.slice(cut).join('').trim();
     g.fillText(Array.from(tail).length>22?Array.from(tail).slice(0,21).join('')+'…':tail,6,244,308);
    }
    g.fillStyle=color;g.fillRect(6,261,308,47);
    g.fillStyle=dark?'#e5ede9':'#071117';g.font='bold 26px monospace';g.fillText('BROWSE CATALOG',28,294);
    g.beginPath();g.moveTo(277,274);g.lineTo(291,285);g.lineTo(277,295);g.fill();
    // Small contact reader beneath the tilted console.
    g.translate(0,338);g.fillStyle='#102329';g.fillRect(4,4,144,144);g.strokeStyle=ink;g.lineWidth=7;
    for(const r of [26,47,68]){g.beginPath();g.arc(48,76,r,-.79,.79);g.stroke()}
    g.fillStyle=ink;g.fillRect(36,69,13,14);g.restore();
   }
  }
  const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
  // Stock of the sleeping pods' built-in vending unit, taken from the owner's Tesana pod (src/pod/vending.ts): [name, category, price, shape, description, label colours...]. Display and flavour only: nothing is charged and nothing enters the inventory.
  const POD_VENDING=[["AQUA//NULL","DRINKS",1.2,"bottle","Triple-filtered condensation water. Zero minerals, zero memories.","#d6f1ff","#77bde8","#0b2a44","#ffffff"],["SYNTH COLA","DRINKS",1.8,"bottle","Lab-grown cola flavour with extra fizz. Tastes like somebody else’s nostalgia.","#5a1c22","#2a0a10","#ffffff","#ff4fbf"],["VOLT RUSH","DRINKS",2.4,"can","High-voltage citrus energy drink. Keeps you wired through any night shift.","#1b1b22","#08080c","#e9ff3a","#e9ff3a"],["KAIJU FUEL","DRINKS",2.6,"can","Monster-sized yuzu-ginger energy. Not responsible for any stomping.","#7a2cc9","#3a0f6e","#ffb347","#ff7a1a"],["MOCHI MILK","DRINKS",1.6,"stubby","Sweet peach soy milk in a stubby can. A capsule-hotel favourite.","#ffd9e4","#ff9fbf","#7a2346","#ffffff"],["GREEN NEON","SMOKABLES",14.0,"jar","Hand-trimmed herbal buds sealed fresh in a clear jar. Grown under pod lights on level B3.","#ffffff","#eaf6e2","#174a1c","#2fbf4f"],["MIDNIGHT KUSH","SMOKABLES",16.5,"jar","Dense, frosty buds with orange hairs. Strictly fictional, strictly after hours.","#f4fff0","#d8f0d0","#0f3a18","#1f9a3a"],["CRUNCH//CORE","SNACKS",1.4,"bag","Sea-salt kelp crisps. Loud enough to wake the neighbouring pod.","#2b7cff","#103c9c","#ffffff","#ffe066"],["NIGHT BENTO","FOOD",4.8,"bento","Rice, pickles and printed “salmon”. Best before tomorrow, probably.","#f4f4ec","#d8e8d0","#14402a","#2fbf71"],["DREAMLEAF","SMOKABLES",7.2,"tin","Herbal smoking blend in a pocket tin. Lavender, mugwort and something else.","#4a3a6a","#24183a","#d8c8ff","#9a7aff"],["BLACK ORCHID","SMOKABLES",5.5,"pack","Dark clove cigarettes, 20 per pack. Fictional — and still bad for you.","#141016","#050406","#d9b45a","#d9b45a"],["KOI MENTHOL","SMOKABLES",5.2,"pack","Ice-cold menthol slims. Smoking permitted in designated pods only.","#22c4b8","#0a6a6a","#ffffff","#ff6a3a"],["HAZE STIK","VAPES",6.9,"vape","Disposable vapour stick, about 3000 puffs. Flavour: Neon Grape.","#ff4fd0","#4fc8ff","#ffffff","#1a0a2a"],["VAPR PODS","VAPES",4.4,"carts","Three refill cartridges, Mango Ice. Fits most street-market vape sticks.","#ffcf3a","#ff7a2a","#2a1206","#ffffff"],["PATCH-UP KIT","MEDICAL",12.0,"medkit","Wound-sealant spray, gauze, painkillers and a foil blanket.","#f6f6f8","#dcdce4","#1a2a24","#20c070"],["ICEBREAKER","ELECTRONICS",19.99,"chip","4 TB data shard, pre-loaded with… you didn’t buy this here.","#101418","#04060a","#4fe8ff","#4fe8ff"],["CELL-PAK ×4","POWER",3.3,"cells","Long-life power cells for remotes, cyberdecks and wake-up lamps.","#1a1a1e","#2a2a30","#ff9a2a","#ff9a2a"],["LINK CABLE","ELECTRONICS",3.8,"cable","Braided universal data and charge cable. One metre of pure connection.","#e8e4ee","#bcb4cc","#2a1a3a","#b24ad4"],["O₂ BOOST","MEDICAL",4.9,"spray","Emergency oxygen can for smog days and very long elevator rides.","#ffffff","#cfe8ff","#1a4a8a","#4f8cff"],["PARCEL ???","BLACK MARKET",33.0,"parcel","Taped, unmarked and slightly warm. No refunds. No questions.","#b08a5a","#8a6638","#2a1a0a","#c02020"],["NULL OG","DISPENSARY",18.0,"tub","Loose flower in a clear tub on the dispenser stand. Dense, pale green, sticky.","#e8f4e0","#cfe6c4","#0c0c10","#3fd6ff"],["B3 HAZE","DISPENSARY",15.5,"pouch","A zip pouch of small buds from the level B3 grow. Bright and grassy.","#2f8f3a","#1b5a26","#0c0c10","#b8ff5a"],["PINK STATIC","DISPENSARY",21.0,"tub","Purple-tinged flower with a sweet, sharp smell. Sold by the tub.","#f0e0f4","#dcc4e6","#0c0c10","#ff5bd0"],["LOW TIDE","DISPENSARY",12.0,"pouch","Mellow evening blend in a resealable pouch. Slow and quiet.","#3a7a8f","#1e4a5a","#0c0c10","#7fe6ff"],["ROSIN CARTS","DISPENSARY",24.0,"tub","Pressed rosin cartridges racked upright in a clear tub.","#f4e8c8","#e6c890","#0c0c10","#ffb347"]].map((d,i)=>({code:'ABCDE'[Math.floor(i/5)]+(i%5+1),name:d[0],category:d[1],price:d[2],kind:d[3],description:d[4],art:d.slice(5)}));
  root.VoidPodVending={products:POD_VENDING};

  // ---- Layout -------------------------------------------------------------
  // The owner's redesigned map (2026-10-26). World metres: x runs east, z runs north.
  //   Avenue: a wide street across the north edge, open-ended into the wider city.
  //   Main street: runs south from the avenue down to the access road.
  //   Landing pad: in the south-west, joined by a short passage and the access road to the main street.
  //   Alley: turns east off the main street; the District door opens off its south side.
  // The District keeps its own plan (the local metres below, door at local 0,20), turned a half turn so its
  // door faces the alley and the hallway runs south. A half turn is its own inverse: toWorld also maps back.
  const MK=typeof module!=='undefined'?require('./milked.js'):root.VoidMilked;
  // The three quarters and the checkpoints between them (ncz-quarters.js): which quarter a build makes, and the gates' collision.
  const QT=typeof module!=='undefined'?require('./ncz-quarters.js'):root.VoidQuarters;
  const UGM=()=>{try{return typeof module!=='undefined'?require('./ncz-underground.js'):root.VoidUnderground||null;}catch{return null;}};   // the tunnels under the city (ncz-underground.js)
  const industrial=typeof module!=="undefined"?require("./ncz-industrial.js"):root.VoidIndustrial;
  const CT=typeof module!=='undefined'?require('./ncz-containers.js'):root.VoidContainers;   // The Outskirts' container homes (the owner, 16 Nov 2026)
  const FS=typeof module!=='undefined'?require('./ncz-food-stands.js'):root.VoidFoodStands;
  const DOOR={x:126.9,z:-61.9};
  const toWorld=(x,z)=>[DOOR.x-x,DOOR.z+20-z];
  const streets={avenue:[2,152,-20,-5],main:[51,71,-124,-20],alley:[71,136,-61.6,-55.5],road:[13,51,-121,-116],freightAccess:[5,13,-121,-116],passage:[37.5,44,-116,-92],pad:[13,37.5,-106,-86],
    // City expansion (the owner's brief, 2026-10-27): walkable streets out to three future districts. The neighbourhood above is
    // unchanged; only the avenue's closed ends and the main street's south end now open onto these.
    avenueWest:[-60,2,-20,-5],corporate:[-120,-60,-40,15],avenueEast:[152,200,-20,-5],
    // Far South (the owner, 16 Nov 2026): Main Street goes on south through the South Gate (A5, z -130..-124) into a second stretch, to the Far South Gate (A6, z -224..-218, shut for now).
    // This replaces the narrow retired "Main Street South" and "Container Settlement" placeholders that stood here.
    southGate:[51,71,-130,-124],farSouth:[51,71,-224,-130],
    // The Outskirts (the owner, 16 Nov 2026), past the Far South Gate: a compact gravel hub and two lanes that end at containers (ncz-containers.js builds the homes on it).
    outskirts:[36,92,-260,-224],outskirtsWest:[20,36,-250,-240],outskirtsEast:[92,108,-248,-240],
    // Milked (the owner's brief, 2026-11-16): a quiet dead-end side street off Main Street's east side and the service alley behind the building (milked.js).
    milkedLane:MK.LANE,milkedAlley:MK.ALLEY};
  // The back alleys, bays and yards behind the housing (ncz-backalleys.js, the owner 20 Nov 2026): open ground like the streets (keys 'back-<piece>-<i>'), so the city blocks and their
  // plot buildings are carved round them (the plots' back facades face them). Their own ground and dressing are drawn by ncz-backalleys.js build().
  const BA=typeof module!=='undefined'?require('./ncz-backalleys.js'):root.VoidBackAlleys;if(BA)Object.assign(streets,BA.streetRects());
  // Future districts: placeholders until the owner supplies their designs. Each streams its own detail as you approach.
  const districts=[
    {id:'corporate',name:'Corporate District',lines:['CORPORATE DISTRICT','FUNCTION GATE'],rect:streets.corporate,center:[-90,-12.5],taxi:[-90,-12.5],heading:Math.PI/2,placeholder:false,built:true,scene:'corporate',retired:true},
    {id:'milked',name:'Milked',lines:['MILKED','LIVE BROADCAST STUDIOS'],rect:MK.BOUNDS.rect,center:[(MK.FOOTPRINT[0]+MK.FOOTPRINT[1])/2,(MK.FOOTPRINT[2]+MK.FOOTPRINT[3])/2],taxi:MK.TAXI.position,heading:MK.TAXI.heading,placeholder:false,built:true}];   // (the Container Settlement placeholder is gone: Far South stands where it was)
  // Taxi landing zones: open street wide enough for the cab, clear of doors, the ship and the sidewalk crowd.
  // Since the quarters (2026-11-16) these are the road taxis' kerbside stops (ncz-quarters.js STOPS); the sky cabs and their landing zones are gone.
  // LEGACY_ZONES: where the old zones were. Only the overhead-cable layout still reads it, so the cables hang where they always did.
  const taxiZones=QT.STOPS.map(s=>({id:s.id,name:s.name,position:s.position.slice(),heading:s.heading,quarter:s.quarter}));
  const LEGACY_ZONES=[{id:'main',name:'Main Street',position:[61,-100],heading:0},{id:'avenue',name:'The avenue',position:[40,-12.5],heading:Math.PI/2},{id:'alley-mouth',name:'Main Street by the alley',position:[61,-66],heading:0},{id:'passage',name:'The passage by the landing pad',position:[40.75,-101],heading:0},
    ...districts.map(d=>({id:d.id,name:d.name,position:d.taxi,heading:d.heading,district:d.id}))];
  // Places with their own walls: the District (with its front wall on the alley) and the roof terrace.
  // The nightclub (ncz-nightclub.js) is on a local server only until its licence is cleared; elsewhere nothing below changes.
  const NC=typeof module!=='undefined'?require('./ncz-nightclub.js'):root.VoidNightclub,club=NC&&NC.enabled()?NC:null;
  const footprints={district:[109.4,144.4,-120.4,-61.6],terrace:[78.4,99.4,-116.4,-95.4],milked:MK.FOOTPRINT,...(club?{club:club.RECT}:{})};
  const inside=([x0,x1,z0,z1],x,z,m=0)=>x>=x0-m&&x<=x1+m&&z>=z0-m&&z<=z1+m;
  // Where a world point is: the streets, the District interior or the terrace (music, comms and tests use this).
  function zone(p){const [lx,lz]=toWorld(p.x,p.z);if(inside(footprints.terrace,p.x,p.z))return {area:'terrace',x:lx,z:lz};if(inside(footprints.district,p.x,p.z,.01)&&lz>=19.8)return {area:'district',x:lx,z:lz};return {area:'street',x:p.x,z:p.z};}

  const solids=[];
  const wall=(id,x1,z1,x2,z2,h=6,t=.4)=>{const w=Math.abs(x2-x1)||t,d=Math.abs(z2-z1)||t;solids.push({id,position:[(x1+x2)/2,h/2,(z1+z2)/2],size:[w,h,d]});};
  // District (local metres). The front wall closes the building either side of the vestibule.
  solids.push({id:'district-door',position:[0,1.6,20],size:[6,3.2,.3]});
  solids.push({id:'district-inner-door',position:[0,1.6,26],size:[6,3.2,.3]});
  wall('district-front-west',-17.5,19.85,-3,19.85,8,.3);wall('district-front-east',3,19.85,17.5,19.85,8,.3);
  wall('vestibule-west',-3,20,-3,26);wall('vestibule-east',3,20,3,26);
  // Hallway walls with openings to each room.
  const left=[[26,31.5],[36.5,46.5],[52.5,59.5],[64.5,70.5]],right=[[26,30.5],[35.5,44.5],[49.5,60.5],[64.5,70.5]];
  left.forEach(([a,b],i)=>wall('hall-west-'+i,-3,a,-3,b));right.forEach(([a,b],i)=>wall('hall-east-'+i,3,a,3,b));
  // The hallway runs straight into the Sleeping Pods at the back of the building (2026-11-12: the pods moved here from the west room; the stairs to the terrace moved
  // to this room's east end). The room spans the full width behind the old pod room and the meeting room: z 70.5..78.3.
  wall('pods-rear-sw',-17,70.5,-3,70.5);wall('pods-rear-se',3,70.5,17,70.5);wall('pods-rear-west',-17,70.5,-17,78.3);wall('pods-rear-east',17,70.5,17,78.3);wall('pods-rear-north',-17,78.3,17,78.3);
  // VR arcade (west, z 28..44): two glass booths along the back, a viewing strip by the hallway.
  wall('vr-north',-17,28,-3,28);wall('vr-west',-17,28,-17,44);wall('vr-south',-17,44,-3,44);
  wall('vr-booth-glass',-8.5,29,-8.5,43,3,.15);wall('vr-booth-partition',-17,36,-8.5,36,3,.15);
  solids.push({id:'arcade-terminal',position:[-6.85,.8,36],size:[.7,1.6,1.1]}); // the VR terminal kiosk
  // Vending alcove (west, z 46.5..52.5).
  wall('vend-back',-7,46.5,-7,52.5);wall('vend-n',-7,46.5,-3,46.5);wall('vend-s',-7,52.5,-3,52.5);
  // The west room (z 55..70): the retro arcade (the Sleeping Pods stood here until 2026-11-12). ARCADE lists every cabinet: where it stands, which way it
  // faces (ry, the same turn the build gives it) and which game it carries. One is playable (Blackout Protocol); the others are placeholders for games to come.
  // A small room (the owner, 2026-11-12: about five games): x -10.5..-3, z 57.5..66.5, opening onto the hallway. The rest of the old pod room is closed off behind it.
  wall('arc-north',-10.5,57.5,-3,57.5);wall('arc-west',-10.5,57.5,-10.5,66.5);wall('arc-south',-10.5,66.5,-3,66.5);
  // Bar (east, z 28..42).
  wall('bar-north',3,28,17,28);wall('bar-east',17,28,17,42);wall('bar-south',3,42,17,42);
  // Admin & Iris shop (east, z 43..53).
  wall('shop-north',3,43,17,43);wall('shop-east',17,43,17,53);wall('shop-south',3,53,17,53);
  // Meeting room (east, z 56..69); its door stays shut unless Admin opens it.
  wall('meet-north',3,56,15,56);wall('meet-east',15,56,15,69);wall('meet-south',3,69,15,69);
  solids.push({id:'meeting-door',position:[3,1.6,62.5],size:[.3,3.2,4]});
  // The shop's stock cage: a wire-mesh partition across the room behind Admin and Iris (the owner, Nov 2026). Staff only: nobody walks through it. Drawn by the shop, not as a wall.
  solids.push({id:'shop-storage-partition',position:[10,1.7,51.75],size:[13.4,3.4,.14]});
  for(const k of storeKiosks)solids.push({id:k.id,position:[k.x,.65,k.z],size:[.72,1.3,.65]});
  // Furniture that blocks movement.
  for(const [id,x,z,w,d] of [['bar-counter',10,38.5,9,1.1],['shop-counter',10,47.2,8,1.1],['meeting-table',9,62.5,4,2.4],['pods-row',0,76.9,13,2.6]])solids.push({id,position:[x,.6,z],size:[w,1.2,d]});
  // Hallway clutter that blocks movement (2026-11-13): two crate stacks and two benches against the walls, clear of every doorway.
  for(const [id,x,z,w,h,d] of [['prop-hall-crates-w',-2.2,38.2,.8,1.3,1.2],['prop-hall-bench-e',2.35,54,.5,.9,2],['prop-hall-crates-e',2.2,67.2,.8,1.3,1.2],['prop-hall-bench-w',-2.35,55.5,.5,.9,2]])solids.push({id,position:[x,h/2,z],size:[w,h,d]});
  // Smoking terrace, an open roof reached by the stairs at the hallway end.
  wall('terrace-north',28,58,48,58,1.1);wall('terrace-south',28,78,48,78,1.1);wall('terrace-west',28,58,28,78,1.1);wall('terrace-east',48,58,48,78,1.1);

  // Five cabinets in a row along the back wall, facing the doorway; the middle one is playable. To add a game: give a cabinet its id here, add it to GAMES in
  // the arcade build below (name, colours, attract loop), and, if it is playable, to district-arcade.js.
  const ARCADE=['metashift','hotel-headshots','blackout-protocol','corporate-zombies','underground-overdrive'].map((game,i)=>({id:'arcade-cab-'+String(i+1).padStart(2,'0'),x:-9.9,z:58.6+i*1.7,ry:-Math.PI/2,game,playable:true}));
  solids.push({id:'arc-west-row',position:[-9.9,.9,62],size:[.9,1.8,7.7]});
  const interactions=[
    // Admin and Iris are both at the counter, except while the first faction payment waits and Admin is 'occupied' (doc 06).
    {id:'admin',label:'SPEAK WITH ADMIN',position:[8,1.7,46.2],action:'admin',range:3,when:{notFlags:{adminOccupied:true}}},
    {id:'district-iris',label:'SPEAK WITH IRIS',position:[12.5,1.7,46.2],action:'district-iris',range:3},
    // Admin's ordnance counter (ship-loadout.js): for pilots (a ship granted: story.flags.loadoutApp), so it is reachable even while Admin has a mission to offer.
    {id:'admin-ordnance',label:'ADMIN’S COUNTER · SHIP ORDNANCE',position:[10.2,1.7,46.2],action:'admin-ordnance',range:1.6,when:{flags:{loadoutApp:true},notFlags:{adminOccupied:true}}},
    {id:'district-shop',label:'BROWSE THE SHOP',position:[14.8,1.7,50.5],action:'district-shop',range:2.8},
    ...storeKiosks.map(k=>({id:k.id,label:'SHOP · '+k.name.toUpperCase(),action:'catalog-vendor',vendor:k.id,position:[k.x,1.2,k.z+.48],range:1.55})),
    ...['vend-drinks','vend-dispensary','vend-neurohackers'].map((id,i)=>({id,label:'SHOP · '+id.slice(5).toUpperCase(),action:'catalog-vendor',vendor:id,position:[-5.7,1.35,47.6+i*1.9],range:1.15})),
    {id:'district-shop-here',label:'SHOP HERE',position:[6.2,1.7,50.5],action:'district-shop-here',range:2.2},
    {id:'district-bar',label:'TALK TO THE BARTENDER',position:[10,1.7,37.2],action:'district-bar',range:3},
    {id:'district-vr',label:'ACCESS VR EXPERIENCES',position:[-6.2,1.7,36],action:'district-vr',range:3},
    {id:'district-vending',label:'VENDING MACHINES',position:[-5,1.7,49.5],action:'district-vending',range:2.6},
    ...Array.from({length:10},(_,k)=>({id:k?'district-pod-'+String(k+1).padStart(2,'0'):'district-pod',label:(k<5?'ENTER':'CLIMB INTO')+' SLEEPING POD '+String(k+1).padStart(2,'0'),position:[-5.2+(k%5)*2.6,1.7,k<5?74.3:72.9],action:'district-pod',podIndex:k+1,range:1.35})),
    // One interaction per working cabinet. Keep their placement in sync with ARCADE.
    {id:'district-arcade-blackout',label:'PLAY BLACKOUT PROTOCOL',position:[-8.9,1.7,62],action:'district-arcade',game:'blackout-protocol',range:.95},
    {id:'district-arcade-zombies',label:'PLAY CORPORATE ZOMBIES',position:[-8.9,1.7,63.7],action:'district-arcade',game:'corporate-zombies',range:.95},
    {id:'district-arcade-hotel',label:'PLAY HOTEL HEADSHOTS',position:[-8.9,1.7,60.3],action:'district-arcade',game:'hotel-headshots',range:.95},
    {id:'district-arcade-metashift',label:'PLAY METASHIFT',position:[-8.9,1.7,58.6],action:'district-arcade',game:'metashift',range:.95},
    {id:'district-arcade-overdrive',label:'PLAY UNDERGROUND//OVERDRIVE',position:[-8.9,1.7,65.4],action:'district-arcade',game:'underground-overdrive',range:.95},
    {id:'district-wardrobe',label:'WARDROBE',position:[-9,1.7,72.1],action:'district-wardrobe',range:2.6},
    {id:'district-meeting',label:'MEETING ROOM / PRIVATE',position:[2.4,1.7,62.5],action:'district-meeting',range:2.6},
    {id:'district-stairs',label:'CLIMB TO THE SMOKING AREA',position:[14.6,1.7,74.4],action:'district-stairs',range:2.6},
    {id:'district-stairs-down',label:'GO BACK DOWNSTAIRS',position:[30,1.7,68],action:'district-stairs-down',range:2.6}
  ];
  // The city blocks between the streets: solid wherever there is no street, District or terrace.
  // A half-metre grid merged into row runs, then runs of equal width stacked into boxes.
  // The walled area: the old neighbourhood plus the expansion (x west..east, z south..north).
  const cityBox=[-140,250,-262,20];
  function blocks(){
    const S=.5,[X0,X1,Z0,Z1]=cityBox,open=[...Object.values(streets),...Object.values(footprints)],runs=new Map(),out=[];
    // Row by row: the open cells are those whose centres fall inside a street or footprint, so each row's solid runs are the
    // gaps between the open intervals, snapped to the half-metre grid (the same boxes a cell-by-cell scan gives, much faster).
    const cells=(X1-X0)/S;
    for(let z=Z0;z<Z1;z+=S){const cz=z+S/2,spans=open.filter(r=>cz>=r[2]&&cz<=r[3]).map(r=>[Math.max(0,Math.ceil((r[0]-X0-S/2)/S)),Math.min(cells,Math.floor((r[1]-X0-S/2)/S)+1)]).filter(([i,j])=>j>i).sort((p,q)=>p[0]-q[0]);
     let i=0;const solid=[];for(const [a,b] of spans){if(a>i)solid.push([i,a]);i=Math.max(i,b);}if(i<cells)solid.push([i,cells]);
     for(const [a,b] of solid){const x0=X0+a*S,x1=X0+b*S,key=x0+':'+x1,prev=runs.get(key);if(prev&&prev.z1===z)prev.z1=z+S;else{const r={x0,x1,z0:z,z1:z+S};runs.set(key,r);out.push(r);}}}
    return out.map((r,i)=>({id:'city-block-'+i,position:[(r.x0+r.x1)/2,15,(r.z0+r.z1)/2],size:[r.x1-r.x0,30,r.z1-r.z0]}));
  }
  const cityBlocks=blocks();
  const signs=[];
  // The layout split by where each piece belongs (street, District or terrace), using zone(). The data-level seam for loading the interior on its own.
  // Project a world box through the meeting room's four-metre opening.
  // The three opaque walls run from 56 to 69. Leave extra clearance at
  // the jambs and keep every box which straddles a wall or grazes the opening.
  function behindBriefingWall(eye,lo,hi,pad=0){
    const doorX=DOOR.x-3,mid=DOOR.z+20-62.5;
    const low=lo.z-pad-mid,high=hi.z+pad-mid;
    if(lo.y<-.15||hi.y>4.07)return false;
    if(lo.x-pad<=doorX+.22&&low<=6.7&&high>=-6.7)return false;
    if(hi.x+pad<doorX)return true;
    // The projection is linear on each side plane. Test the corner
    // closest to the open half-space, including oblique views.
    const dz=eye.z-mid,dx=doorX-eye.x;
    const near=Math.max(doorX,lo.x-pad)-doorX,far=hi.x+pad-doorX;
    return (low-2.15)*dx>(2.15-dz)*(dz>2.15?near:far)||
           (high+2.15)*dx<(-2.15-dz)*(dz< -2.15?near:far);
  }
  function briefingApproach(x,z,inside){
    // Beyond the shop partition, or already inside the private room.
    if(x>=3&&z>56&&z<69)return true;
    return x>=-3&&z>(inside?58.65:59.15)&&z<70.5;
  }
  function briefingInvited(s){
    const meeting=s?.universe?.missions?.['m011-leverage'];
    return !!meeting?.acquired&&!meeting.completed;
  }
  function layoutByArea(){const l=layout(),out={street:{solids:[],interactions:[]},district:{solids:[],interactions:[]},terrace:{solids:[],interactions:[]}};
    for(const k of ['solids','interactions'])for(const item of l[k])out[zone({x:item.position[0],z:item.position[2]}).area][k].push(item);return out;}
  function withKiosks(location){
    const kiosks=configuredKiosks();
    if(JSON.stringify(kiosks)===JSON.stringify(location.kiosks))return location;
    const byId=new Map(kiosks.map(k=>[k.id,k]));
    function positioned(row,prompt){
      const k=byId.get(row.id);if(!k)return row;
      const [x,z]=toWorld(k.x,k.z+(prompt?.48:0));
      return {...row,position:[x,row.position[1],z],...(prompt?{vendor:k.vendor,label:'SHOP · '+k.name.toUpperCase()}:{})};
    }
    return {...location,kiosks,solids:location.solids.map(s=>positioned(s,false)),interactions:location.interactions.map(i=>positioned(i,true))};
  }
  function fullLayout(){
    const kiosks=configuredKiosks(),byId=new Map(kiosks.map(k=>[k.id,k]));
    const placed=solids.map(s=>{const k=byId.get(s.id);const [x,z]=toWorld(k?.x??s.position[0],k?.z??s.position[2]);return {...s,position:[x,s.position[1],z],size:s.size.slice()};});
    const items=interactions.map(i=>{const k=byId.get(i.id);const [x,z]=toWorld(k?.x??i.position[0],k?k.z+.48:i.position[2]);return {...i,...(k?{vendor:k.vendor,label:'SHOP · '+k.name.toUpperCase()}:{}),position:[x,i.position[1],z]};});
    return {kiosks,id:'neochinatown',name:'NEOCHINATOWN / TESSALY',kind:'city',district:true,bounds:[260,270],spawn:[31,1.7,-96],yaw:2.44,color:'#3a2f4a',music:'earth',ship:'starter',
    solids:[...placed,...(club?club.solids():[]),...MK.solids(),...(BA?BA.solids():[]),...cityBlocks.map(s=>({...s,position:s.position.slice(),size:s.size.slice()})),{id:'ship',shipHull:true,position:[22,2,-96],size:[3.6,4,10.5]}],
    interactions:[{id:'board',label:'BOARD YOUR SHIP',position:[27,1.7,-98],action:'board',range:3.5,when:{notFlags:{shipAccess:'none'}}},{id:'terminal',label:'LANDING TERMINAL',position:[34.5,1.7,-103],action:'terminal',range:3},
     // The club's bar (ncz-nightclub.js), when the club is there.
     ...(club?[club.djRequest,{id:'club-bar',label:'ORDER A DRINK',position:[club.BUILT.bar.x,1.7,club.BUILT.bar.z],action:'club-bar',range:2.4}]:[]),...MK.interactions('street'),...items],signs:[]};}
  // The layout of one environment. 'all' is the original combined layout. The entrance (outer door, front wall, vestibule, inner door and
  // scanner) belongs to both 'street' and 'interior', so the player stands in the same vestibule when one replaces the other.
  const ENTRANCE=new Set(['district-door','district-inner-door','district-front-west','district-front-east','vestibule-west','vestibule-east']);
  const insideSide=item=>{const a=zone({x:item.position[0],z:item.position[2]}).area;return a==='district'||a==='terrace';};
  // quarter (street only): 'port' | 'oldtown' | 'avenue'. The layout of that quarter: the same city, plus its gates' walls and doors, its own spawn and name.
  function layout(area='all',quarter=null){
    const l=fullLayout();if(area==='all')return l;
    const keep=area==='interior'?insideSide:i=>!insideSide(i)||ENTRANCE.has(i.id),base={...l,area,solids:l.solids.filter(keep),interactions:l.interactions.filter(keep)};
    // The underground (ncz-underground.js, 20 Nov 2026): its own walls, doors and prompts only; none of the city's.
    if(area==='street'&&QT.valid(quarter)&&industrial.quarters[quarter]){
      const w=industrial.layout(quarter),q=industrial.quarters[quarter];return {...base,quarter,quarterName:q.name,spawn:q.spawn.slice(),yaw:q.yaw,solids:[...w.solids,...QT.solids(quarter)],interactions:w.interactions};
    }
    if(area==='street'&&quarter==='underground'&&UGM()){const U=UGM(),w=U.walking(),Q=QT.QUARTERS.underground;if(w&&Q)return {...base,quarter:'underground',quarterName:Q.name,spawn:Q.spawn.slice(),yaw:Q.yaw,solids:w.solids,interactions:w.interactions.slice(),underground:true};}
    if(area==='street'){const q=QT.valid(quarter),Q=q&&QT.QUARTERS[q],food=FS?.STANDS[q]&&!(q==='port'&&root.VoidPort?.enabled);return Q?{...base,quarter:q,quarterName:Q.name,spawn:Q.spawn.slice(),yaw:Q.yaw,solids:[...base.solids,...QT.solids(q),...(q==='outskirts'&&CT?CT.solids():[]),...(food?FS.solids(q):[])],interactions:[...base.interactions,...(q==='outskirts'?[{id:'range-security',action:'outskirts-range-security',label:'ENTER SECURITY VESTIBULE',position:[103,-1.6,-244],range:1.65}]:[]),...QT.callPrompts(q),...(food?[FS.prompt(q),...FS.seatPrompts(q)]:[])]}:base;}   // callPrompts: CALL A TAXI at every stop's post and by the District's door
    const [x,z]=toWorld(0,22.5);delete base.ship;
    return {...base,name:'THE DARKNET DISTRICT',spawn:[x,1.7,z],yaw:Math.PI};
  }

  // ---- Presentation -------------------------------------------------------
  const ads=()=>(root.VoidAds?.brands||[]).map(b=>b.id);
  function padShipRequest(state,quarter,shipModel,parent){
    let ship;
    return ()=>{
      if(state?.story?.flags?.shipAccess==='none'||quarter&&quarter!=='port')return false;
      if(!ship){ship=shipModel(state?.activeShip||'starter','friendly',parent,{landed:true});ship.position.set(22,1.9,-96);ship.scaling.setAll(2.2);ship.rotation.y=Math.PI;}
      return true;
    };
  }
  // Authored street segments and slab dimensions shared by visual street construction and isolated physical ground planning.
  function streetEdges(){return [
     {street:'avenue',a:[2,-5],b:[152,-5],n:[0,1],gaps:[]},{street:'avenue',a:[2,-20],b:[152,-20],n:[0,-1],gaps:[[51,71]]},
     {street:'main',a:[51,-124],b:[51,-20],n:[-1,0],gaps:[[-121,-116]]},{street:'main',a:[71,-124],b:[71,-20],n:[1,0],gaps:[[-61.6,-55.5]]},   // (Milked's two side streets left this edge on 16 Nov 2026: its frontage is closed all the way along)
     {street:'road',a:[13,-116],b:[51,-116],n:[0,1],gaps:[[37.5,44]]},{street:'road',a:[13,-121],b:[51,-121],n:[0,-1],gaps:[]},
     {street:'passage',a:[37.5,-116],b:[37.5,-106],n:[-1,0],gaps:[]},{street:'passage',a:[44,-116],b:[44,-92],n:[1,0],gaps:[]},
     {street:'pad',a:[13,-106],b:[13,-86],n:[-1,0],gaps:[]},{street:'pad',a:[13,-86],b:[37.5,-86],n:[0,1],gaps:[]},{street:'pad',a:[37.5,-92],b:[37.5,-86],n:[1,0],gaps:[]},{street:'pad',a:[13,-106],b:[37.5,-106],n:[0,-1],gaps:[]},
     // Far South: Main Street's second stretch, between the two gates (the last entries, so nothing above changes its place in the sequence of random numbers). Milked's side street and service alley open on its east side.
     {street:'main',a:[51,-218],b:[51,-130],n:[-1,0],gaps:[]},{street:'main',a:[71,-218],b:[71,-130],n:[1,0],gaps:[[MK.LANE[2],MK.LANE[3]],[MK.ALLEY[2],MK.ALLEY[3]]]}];}
    const along=(e,t)=>[e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t];
    const inGap=(e,p)=>e.gaps.some(([g0,g1])=>{const c=e.n[0]?p[1]:p[0];return c>g0-1.5&&c<g1+1.5;});
  function* streetEdgeSegments(e){const len=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);for(let s=0;s<len;s+=7){const t0=s/len,t1=Math.min(1,(s+7)/len),p=along(e,(t0+t1)/2),seg=(t1-t0)*len;if(!inGap(e,p))yield {s,p,seg};}}
  function streetSidewalkSpec(e,p,seg){const sw=e.street==='avenue'||e.street==='main'?3:e.street==='road'?1.5:0;if(!sw)return null;const into=[-e.n[0],-e.n[1]],c=[p[0]+into[0]*sw/2,p[1]+into[1]*sw/2];return {size:e.n[0]?[sw,.18,seg]:[seg,.18,sw],position:[c[0],.09,c[1]]};}
  // Data only: exact ordinary Old Town sidewalk culling, without creating scene resources or authorizing movement.
  function oldTownPavementSpecs(){const out=[];for(const e of streetEdges())for(const {p,seg} of streetEdgeSegments(e)){const slab=streetSidewalkSpec(e,p,seg);if(!slab)continue;const [x,,z]=slab.position;if(x>=-6&&x<=160&&z>=-270&&z<=2&&!QT.keepDetail('oldtown',x,z))continue;out.push(slab);}return out;}
  // Only the authored freight approach east of the gate. Not a complete Old Town
  // destination, a street mount, an actor, or permission to cross the road.
  function buildOldTownFreightGround({B,scene,parent,quarter}={}){
    const engine=scene?.getEngine?.();
    if(quarter!=='oldtown'||!B?.MeshBuilder||scene?.isDisposed!==false||
       !Array.isArray(engine?.scenes)||engine.scenes.includes(scene)||
       parent?.getScene?.()!==scene||parent?.isDisposed?.()!==false||
       !scene.transformNodes?.includes(parent))throw new TypeError('Invalid private Old Town freight ground owner');
    const [x0,x1,z0,z1]=streets.road;
    const pavement=oldTownPavementSpecs().filter(({size:[w,,d],position:[x,,z]})=>
      d===1.5&&x-w/2>=x0-1e-6&&x+w/2<=x1+1e-6&&
      (Math.abs(z-z0-d/2)<1e-6||Math.abs(z-z1+d/2)<1e-6));
    const owned=new Set(),floors=[];
    let disposing=false;
    function dispose(){
      if(disposing)throw new Error('Old Town freight ground disposal already in progress');
      disposing=true;const errors=[];
      try{for(const mesh of owned){
        try{if(!mesh.isDisposed())mesh.dispose();if(!mesh.isDisposed())throw new Error('Ground mesh disposal incomplete');owned.delete(mesh);}
        catch(error){errors.push(error);}
      }}finally{disposing=false;}
      if(errors.length)throw new AggregateError(errors,'Old Town freight ground disposal incomplete');
    }
    function own(mesh,position){
      if(mesh?.getScene?.()!==scene||!scene.meshes?.includes(mesh)||mesh.isDisposed?.()!==false)
        throw new TypeError('Unowned Old Town ground mesh');
      owned.add(mesh);mesh.parent=parent;mesh.position.set(...position);mesh.isPickable=false;
      floors.push(mesh);
    }
    try{
      own(B.MeshBuilder.CreateGround('ncz-road',{width:x1-x0,height:z1-z0},scene),[(x0+x1)/2,0,(z0+z1)/2]);
      for(const {size:[width,height,depth],position} of pavement)
        own(B.MeshBuilder.CreateBox('sidewalk',{width,height,depth},scene),position);
    }catch(error){
      try{dispose();}catch(cleanupError){
        const failure=new AggregateError([error,cleanupError],'Old Town freight ground construction and rollback failed');
        failure.retryCleanup=dispose;throw failure;
      }
      throw error;
    }
    return Object.freeze({quarter,streetFloors:Object.freeze(floors),dispose});
  }
  function build({scene,parent,quality,characterModel:makeCharacter,shipModel,state,request=null,instance:modelInstance,area='all',quarter=null,kiosks=configuredKiosks(),startStreetPair=null}){
    // QK: the one quarter this street build makes (null: the whole city, as before the quarters). `free` lifts the test for pieces placed by a parent.
    const QK=area==='street'?QT.valid(quarter):null;let free=false;
    const mountStreetPair=options=>startStreetPair?startStreetPair(options):root.VoidStreetPair.start(options);
    // The underground (ncz-underground.js): only the tunnel network is built in its quarter (no city above, no crowd, no weather); the handle has the street's shape.
    if(industrial.quarters[QK])return industrial.build({scene,parent,quality,instance:modelInstance,quarter:QK,startStreetPair:root.VoidStreetPair?mountStreetPair:null});
    if(QK==='underground'&&UGM()){if(root.VoidNeoChinatown)for(const k of ['city','nightclub','booths','podPick','podHover'])root.VoidNeoChinatown[k]=undefined;const h=UGM().build({scene,parent,quality,instance:modelInstance,state});
      if(h){let last=null;const pair=root.VoidStreetPair&&modelInstance?mountStreetPair({B:root.BABYLON,scene,parent,quality,where:{scene:'street',quarter:QK}}):null;
        return {bladeWords:[],rooftop:null,wallScreens:[],city:null,nightlife:null,alleyLife:null,streetPair:pair,streetGlow:null,crosswalks:null,backAlleys:null,sight:null,doors:null,etiquette:null,gates:null,adScreens:null,quarter:QK,underground:h,
          prepare:()=>h.prepare?.(),tick(time){const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;try{h.tick(time,typeof walker!=='undefined'?walker:null);}catch{}try{pair?.tick?.(dt);}catch{}},dispose(){try{pair?.dispose();}catch{}h.dispose();}};}}const inCore=(x,z)=>x>=-6&&x<=160&&z>=-270&&z<=2,roofPiece=/^(water-tank|dish|old-building|alley-building|alley-building-side|alley-roof|alley-south|alley-end|district-facade|district-facade-over-door)$/;   // pieces kept as far as a BUILDING is kept (45 m), not as street detail (2.6 m). 'old-building' is the body of every plot that faces a street: it was missing from this list, so in every quarter those bodies were thrown away and only their roofs, windows and shopfront strips were left standing (the owner, 16 Nov 2026: "Much of NeoChinaTown has gaps in the buildings")
    const dropped=(name,p)=>!!QK&&!free&&target===parent&&inCore(p[0],p[2])&&!(roofPiece.test(name)?QT.keepBuilding(QK,p[0],p[2]):QT.keepDetail(QK,p[0],p[2]));
    const B=root.BABYLON,low=quality==='low',owned=[],districtRoot=new root.BABYLON.TransformNode('district-root',scene);let target=parent,disposed=false;districtRoot.parent=parent;districtRoot.position.set(DOOR.x,0,DOOR.z+20);districtRoot.rotation.y=Math.PI;const textures=[],staticMeshes=new Map(),dynamic=[],v=(x,y,z)=>new B.Vector3(x,y,z);
    // A previous build's handles (club, streaming city, booths) belong to a released environment; clear them so nothing reads them.
    if(root.VoidNeoChinatown)for(const k of ['city','nightclub','booths','podPick','podHover'])root.VoidNeoChinatown[k]=undefined;
    let seed=4127;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
    // Night in a megacity (the owner's references, 2026-10-27): a teal-black sky, blue-green haze that swallows the distant
    // towers, and little ambient light outdoors, so neon, windows and lamps do the lighting. NeoChinatown only: everything
    // is put back on leaving, and the exposure is re-applied each frame in case a quality change resets it.
    const ip=scene.imageProcessingConfiguration,previous={clear:scene.clearColor.clone(),fogMode:scene.fogMode,fogDensity:scene.fogDensity,fogColor:scene.fogColor.clone(),exposure:ip.exposure,contrast:ip.contrast,env:scene.environmentIntensity};
    scene.clearColor=new B.Color4(.02,.05,.06,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.0028;scene.fogColor=new B.Color3(.075,.155,.17);
    // Street grade is darker than the old 1.3 so the tonemapper holds the blacks and the neon stays the bright part.
    // The District interior, including the Sleeping Pod room and its music screens, keeps the previous grade.
    const outsideLook={exposure:1.18,contrast:1.12},insideLook={exposure:1.3,contrast:1.18};
    function applyLook(insideDistrict){const L=insideDistrict?insideLook:outsideLook;if(ip.exposure!==L.exposure)ip.exposure=L.exposure;if(ip.contrast!==L.contrast)ip.contrast=L.contrast;}
    applyLook(area!=='street');scene.environmentIntensity=Math.min(previous.env??1,.3);
    const sun=scene.getLightByName('sun'),ambient=scene.getLightByName('ambient');const lightState={sun:sun?.intensity,ambient:ambient?.intensity,diffuse:ambient?.diffuse?.clone(),ground:ambient?.groundColor?.clone()};
    // Outdoors: a dim teal sky light. Inside the District the original warm level returns (see tick).
    const outdoor={intensity:low?.6:.5,diffuse:new B.Color3(.42,.62,.72),ground:new B.Color3(.12,.07,.16)},indoor={intensity:.8,diffuse:lightState.diffuse,ground:lightState.ground},clubSky={intensity:1.7,diffuse:new B.Color3(.72,.5,.95),ground:new B.Color3(.3,.12,.42)};
    if(sun)sun.intensity=.04;if(ambient){ambient.intensity=outdoor.intensity;ambient.diffuse=outdoor.diffuse;if(ambient.groundColor)ambient.groundColor=outdoor.ground;}
    const mats={};
    function mat(key,hex,{rough=.8,metal=.2,glow=null,alpha=1}={}){if(mats[key])return mats[key];const m=new B.PBRMaterial('ncz-'+key,scene);m.albedoColor=B.Color3.FromHexString(hex);m.roughness=rough;m.metallic=metal;if(glow)m.emissiveColor=B.Color3.FromHexString(glow);if(alpha<1){m.alpha=alpha;m.transparencyMode=2;}owned.push(m);mats[key]=m;return m;}
    function glowMat(key,hex,intensity=1){if(mats[key])return mats[key];const m=new B.StandardMaterial('ncz-'+key,scene);m.diffuseColor=B.Color3.Black();m.emissiveColor=B.Color3.FromHexString(hex).scale(intensity);m.disableLighting=true;owned.push(m);mats[key]=m;return m;}
    // While `discard` is set, built parts are thrown away: an upgraded block (below) still runs its procedural code so the
    // seeded random sequence, and so every sign, window and height elsewhere in the city, stays exactly as it was.
    let discard=false;
    // `framed`: while it is a list, every mesh added is noted, so a finished section can be moved as one rigid piece (the Sleeping Pods are built where they always
    // were and then set down at the back of the building).
    let framed=null;
    let batch=staticMeshes;
    function add(mesh,m,p,merge=true){if(discard||dropped(mesh.name,p)){mesh.dispose();return mesh;}if(framed)framed.push(mesh);mesh.material=m;mesh.position.set(...p);mesh.parent=target;mesh.isPickable=false;mesh.receiveShadows=false;if(merge){if(!batch.has(m))batch.set(m,[]);batch.get(m).push(mesh);}else dynamic.push(mesh);return mesh;}
    const box=(name,size,p,m,merge=true)=>add(B.MeshBuilder.CreateBox(name,{width:size[0],height:size[1],depth:size[2]},scene),m,p,merge);
    const cyl=(name,r,h,p,m,merge=true,t=12)=>add(B.MeshBuilder.CreateCylinder(name,{diameter:r*2,height:h,tessellation:t},scene),m,p,merge);
    function texture(name,w,h,draw){const t=new B.DynamicTexture('ncz-'+name,{width:w,height:h},scene,true);draw(t.getContext(),w,h);t.update();textures.push(t);return t;}
    function texMat(name,t,{glow=false,alpha=false}={}){const m=new B.StandardMaterial('ncz-'+name,scene);owned.push(m);if(glow){m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;}else{m.diffuseTexture=t;m.specularColor=new B.Color3(.08,.08,.1);}if(alpha){m.opacityTexture=t;}return m;}
    function plane(name,w,h,p,m,ry=0,merge=false){const mesh=B.MeshBuilder.CreatePlane(name,{width:w,height:h,sideOrientation:B.Mesh.DOUBLESIDE},scene);add(mesh,m,p,merge);mesh.rotation.y=ry;return mesh;}
    function neon(name,lines,colors,w,h,p,ry=0,bg='rgba(0,0,0,0)',frontOnly=false){if(dropped(name,p)){const none=new B.Mesh(name,scene);none.dispose();return none;}const t=texture(name,512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);const n=lines.length;lines.forEach((text,i)=>{const size=Math.min(H/n*.62,W/(Math.max(4,text.length)*.62));g.font='bold '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';const c=colors[i%colors.length];g.shadowColor=c;g.shadowBlur=18;g.fillStyle=c;g.fillText(text,W/2,H*(i+.5)/n);g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.85)';g.fillText(text,W/2,H*(i+.5)/n);});});const material=texMat(name,t,{glow:true,alpha:true});if(!frontOnly)return plane(name,w,h,p,material,ry);const mesh=B.MeshBuilder.CreatePlane(name,{width:w,height:h,sideOrientation:B.Mesh.FRONTSIDE},scene);add(mesh,material,p,false);mesh.rotation.y=ry;return mesh;}
    // Tessaly ads are painted locally (ad-art.js): ship parts, weapons, security, labour.
    const adMats={},adIds=ads();function adMat(id){if(adMats[id])return adMats[id];const brand=root.VoidAds.brands.find(b=>b.id===id)||root.VoidAds.brands[0];const t=texture('ad-'+brand.id,low?256:512,low?384:768,(g,W,H)=>root.VoidAds.paint(g,W,H,brand));const m=new B.StandardMaterial('ncz-ad-'+brand.id,scene);m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;owned.push(m);adMats[id]=m;return m;}
    let adIndex=0;const nextAd=()=>adIds[(adIndex++)%adIds.length];
    function billboard(w,p,ry,id=nextAd()){const frame=box('billboard-frame',[w+.4,w*1.5+.4,.25],[p[0]+Math.sin(ry)*.15,p[1],p[2]+Math.cos(ry)*.15],mat('frame','#15151a',{rough:.5,metal:.7}));frame.rotation.y=ry;return plane('billboard',w,w*1.5,p,adMat(id),ry);}
    /* The street's advertisement screens (the owner, 16 Nov 2026; ad-screens.js, ad-screens-data.js): animated, with sound from where they stand. They take the
       places of the old static posters on the streets, in the same spots. The old poster sequence still runs (nextAd), so everything else stays put; the one
       spot it gives to The Function's civic notice keeps that silent poster exactly as it was. Where the location table allows no screen, the wall is bare.
       Only the three quarters have them (QK); the District's own posters and the far skyline's are untouched. */
    const adScreens=QK&&root.VoidAdScreens&&root.VoidAdData?root.VoidAdScreens.street({B,scene,quality,quarter:QK,box,add,dropped,mat,glowMat,textures,owned}):null;
    // (20 Nov 2026) the screens are placed after the street edges are walked (below: the kerb stands went onto the walls, a third thinned out)

    // Clear glass: barely tinted, no environment glare, so what is behind it stays readable.
    function glass(key,hex,alpha){if(mats[key])return mats[key];const m=new B.StandardMaterial('ncz-'+key,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.emissiveColor=B.Color3.FromHexString(hex).scale(.08);m.specularColor=new B.Color3(.25,.25,.3);m.alpha=alpha;m.backFaceCulling=false;owned.push(m);mats[key]=m;return m;}
    // Imported models (models below); null when one isn't loaded, so callers keep their built version.
    // A pod arrival only needs the fitting-room view. Start each nearby room's optional assets once,
    // then keep them for the visit so turning around never reloads a figure or prop.
    const nearby=[];
    function whenNear(x,z,start){
     if(!request){start();return;}
     const [wx,wz]=toWorld(x,z);nearby.push({x:wx,z:wz,start});
    }
    function streamNear(player){
     if(!player||state?.story?.flags?.podWakePending)return;
     for(let i=nearby.length-1;i>=0;i--){
      const item=nearby[i];if(Math.hypot(player.x-item.x,player.z-item.z)>32)continue;
      nearby.splice(i,1);item.start();
     }
    }
    function characterModel(id,home,pos,ambient){
     return makeCharacter(id,home,pos,ambient,request?look=>whenNear(pos[0],pos[2],()=>request('crowd:'+look)):null);
    }
    const instance=(key,p,yaw=0)=>{const n=modelInstance?.('district:'+key,target);if(!n)return null;n.position.set(...p);n.rotation.y=yaw;return n;};

    // Shared surfaces.
    const asphaltTex=texture('asphalt',512,512,(g,W,H)=>{g.fillStyle='#16161c';g.fillRect(0,0,W,H);for(let i=0;i<9000;i++){g.fillStyle='rgba('+(rand()<.5?'255,255,255':'0,0,0')+','+(rand()*.06)+')';g.fillRect(rand()*W,rand()*H,1+rand()*3,1+rand()*3);}for(let i=0;i<14;i++){const x=rand()*W,y=rand()*H,r=20+rand()*70,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(40,30,60,.5)');gr.addColorStop(1,'rgba(40,30,60,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}});
    asphaltTex.uScale=6;asphaltTex.vScale=10;
    const asphalt=mat('asphalt','#ffffff',{rough:.28,metal:.35});asphalt.albedoTexture=asphaltTex;
    const panelTex=texture('wall-panels',512,512,(g,W,H)=>{g.fillStyle='#22252b';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=128)for(let x=0;x<W;x+=128){g.fillStyle='rgba(255,255,255,'+(.015+rand()*.03)+')';g.fillRect(x+4,y+4,120,120);g.strokeStyle='#0e1013';g.lineWidth=4;g.strokeRect(x+2,y+2,124,124);for(const [dx,dy] of [[10,10],[118,10],[10,118],[118,118]]){g.fillStyle='#4a4f57';g.fillRect(x+dx-3,y+dy-3,6,6);}}for(let i=0;i<2500;i++){g.fillStyle='rgba(0,0,0,'+(rand()*.12)+')';g.fillRect(rand()*W,rand()*H,1+rand()*8,1);}});
    const metal=mat('dark-metal','#ffffff',{rough:.55,metal:.6});metal.albedoTexture=panelTex;
    const grateTex=texture('grate',256,256,(g,W,H)=>{g.fillStyle='#1b1d21';g.fillRect(0,0,W,H);g.strokeStyle='#2c3036';g.lineWidth=3;for(let i=0;i<W;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();}for(let i=0;i<H;i+=48){g.fillStyle='#111316';g.fillRect(0,i,W,4);}});grateTex.uScale=3;grateTex.vScale=20;
    const floor=mat('grate','#ffffff',{rough:.45,metal:.6});floor.albedoTexture=grateTex;
    const frame=mat('frame','#15151a',{rough:.5,metal:.7}),pipe=mat('pipe','#3a3d42',{rough:.45,metal:.8}),rust=mat('rust','#5a3a2a',{rough:.85,metal:.3}),concrete=mat('concrete','#3b3a40',{rough:.9,metal:0});
    const cyan=glowMat('cyan','#38e8ff',1.1),magenta=glowMat('magenta','#ff3fb4',1.1),amber=glowMat('amber','#ffb347',1),red=glowMat('red','#ff3b3b',1),violet=glowMat('violet','#9b5cff',1),white=glowMat('white','#e8f0ff',.9);

    // Which part of the world this build makes (see docs/void-runner/environment-separation.md): 'all' is the whole city and the District (the original single build),
    // 'street' is NeoChinatown outdoors with the security vestibule, 'interior' is the District behind it with the same vestibule. The vestibule and its two doors are built in both, so a player standing in it sees no change when one environment replaces the other.
    const wantStreet=area!=='interior',wantInterior=area!=='street';
    // Random-number state at the seams, so every sequence is exactly what the single build produced: [before the interior, after it], per quality tier.
    const SEAMS=low?[1343496957,2113650095]:[1240778262,1969206323];
    // ---- The street (everything outdoors); its names the later sections need are returned in sc ----
    // No runtime point lights or extra passes. Fittings register irradiance
    // once during assembly, before the area material warmup.
    const spill=area==='street'&&wantStreet&&paintedLanes[QK]&&B.MaterialPluginBase&&!scene.getEngine().isWebGPU?{sources:[],receivers:[]}:null;
    const murals=wantStreet&&B.MaterialPluginBase&&!scene.getEngine().isWebGPU?(paintedLanes[QK]||[]).map(laneSite):[];
    // Separate compiled programs for each district and light layout.
    for(const m of murals)m.program=2+Object.keys(paintedLanes).indexOf(QK)*2+Number(low);
    const sc=!wantStreet?{}:(function buildStreet(){
    // ---- Streets, landing pad and skyline (world metres, the owner's map 2026-10-26) ----
    const S=streets,overlaps=(x0,x1,z0,z1,m=.4)=>[...Object.values(S),...Object.values(footprints)].some(([a,b,c,d])=>x0<b+m&&x1>a-m&&z0<d+m&&z1>c-m);
    // Ground surfaces keep a 10 m texture repeat whatever their size.
    function ground(name,[x0,x1,z0,z1],m,y=0,repeat=10){const was=free;free=!QK||QT.region(QK).some(([a,b,c,d])=>x0<b&&x1>a&&z0<d&&z1>c);const g=add(B.MeshBuilder.CreateGround(name,{width:x1-x0,height:z1-z0},scene),m,[(x0+x1)/2,y,(z0+z1)/2]);free=was;if(g.isDisposed())return g;g.setVerticesData(B.VertexBuffer.UVKind,g.getVerticesData(B.VertexBuffer.UVKind).map((u,i)=>u*(i%2?(z1-z0):(x1-x0))/repeat));return g;}
    asphaltTex.uScale=asphaltTex.vScale=1;asphaltTex.wrapU=asphaltTex.wrapV=B.Texture.WRAP_ADDRESSMODE;
    // Upgraded surfaces (ambientCG, CC0; docs/VOID_RUNNER_ASSET_LICENSES.md): roads, paving, alley brick, night facades.
    const acg=name=>{const url=(base?new URL('assets/textures/ncz/'+name+'.jpg',base).href:'assets/textures/ncz/'+name+'.jpg'),t=new B.Texture(url,scene,false,true);t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;textures.push(t);return t;};
    asphalt.albedoTexture=acg('road-color');asphalt.bumpTexture=acg('road-normal');asphalt.roughness=.35;asphalt.metallic=.2; // a little wet
    const paving=mat('paving','#5a6680',{rough:.75,metal:.05});paving.albedoTexture=acg('sidewalk-color');paving.bumpTexture=acg('sidewalk-normal');
    // Sidewalk slabs: the paving repeats every 2 m on top and runs round the kerb.
    // Shopfront panels: dark grey with the worn-asphalt grain, so they read as weathered render rather than flat colour.
    const shopfront=mat('shopfront','#5c6067',{rough:.85,metal:.1});shopfront.albedoTexture=acg('road-color');shopfront.bumpTexture=acg('road-normal');
    if(spill)spill.receivers.push(asphalt,paving,shopfront);
    else if(!paintedLanes[QK]){
      shopfront.emissiveTexture=shopfront.albedoTexture;
      shopfront.emissiveColor=new B.Color3(.2,.2,.22);
    }
    const slab=([w,h,d],p)=>{const top=new B.Vector4(0,0,w/2,d/2),kerb=new B.Vector4(0,0,Math.max(w,d)/2,.1);return add(B.MeshBuilder.CreateBox('sidewalk',{width:w,height:h,depth:d,faceUV:[kerb,kerb,kerb,kerb,top,top],wrap:true},scene),paving,p);};
    // Night facades: the face by day, darkened, with its own lit windows. tile = metres one copy covers (wide, high).
    const windowMats=[['office',[28,34]],['apartment',[40,52]],['glass',[30,36]]].map(([n,tile])=>{const m=new B.StandardMaterial('ncz-facade-'+n,scene);m.diffuseTexture=acg('facade-'+n+'-color');m.emissiveTexture=acg('facade-'+n+'-glow');m.diffuseColor=new B.Color3(.3,.3,.36);m.specularColor=new B.Color3(.08,.08,.1);m.metadata={tile};owned.push(m);return m;});
    function tower(x,z,w,d,h,k){const m=windowMats[k%3],[tw,th]=m.metadata.tile,side=a=>new B.Vector4(0,0,a/tw,h/th),cap=new B.Vector4(0,0,.01,.01);const b=add(B.MeshBuilder.CreateBox('tower',{width:w,height:h,depth:d,faceUV:[side(w),side(w),side(d),side(d),cap,cap],wrap:true},scene),m,[x,h/2,z]);const roofY=h+.5;box('tower-crown',[w*.6,1.2,d*.6],[x,roofY,z],frame);if(rand()<.7){cyl('tower-mast',.15,6+rand()*8,[x,roofY+4,z],pipe);add(B.MeshBuilder.CreateSphere('tower-beacon',{diameter:.7,segments:6},scene),red,[x,roofY+9,z]);}if(rand()<.6)box('tower-neon-strip',[.25,h*.7,.25],[x+(w/2+.13)*(x<0?1:-1),h*.45,z-d/2+.6],[cyan,magenta,violet][k%3]);return b;}
    const gravel=mat('gravel','#ffffff',{rough:.95,metal:0});gravel.albedoTexture=acg('road-cracked-color');gravel.albedoColor=new B.Color3(.55,.42,.3);   // The Outskirts: packed gravel, no paved road
    if(spill){
      // Existing illuminated signal heads along the curb. The low preset
      // omits these heads, so the street retains just the frontage light.
      if(!low)for(const crossing of root.VoidCrosswalks?.list(QK)||[]){
        for(const {p:[x,z],face} of crossing.posts){
          const X=crossing.axis==='x';
          spill.sources.push([x+(X?face:0),z+(X?0:face),7.2,.64,.87,1,128]);
        }
      }
      if(QK==='oldtown'||QK==='avenue'){
        const [x,z]=QK==='oldtown'?[109.78,-52]:[17.65,-2.55];
        box('lane-return-arm',[.9,.1,.14],[x-.32,3.84,z],frame);
        box('lane-return-hood',[.36,.13,.76],[x,3.74,z],frame);
        box('lane-return-lens',[.31,.05,.69],[x,3.65,z],white);
        spill.sources.push([x+1,z,6,.55,.81,1,202]);
      }
      if(QK==='far-south'){
        // Milked wayfinding sign, entrance lamps, window, rear cage and service light.
        const [dx,dz]=MK.OFFSET;
        for(const [x,z,r,red,g,b] of [
          [69.9,-73.2,7,1,.32,.55],[81.75,-72.5,6,1,.73,.55],
          [88.6,-72,5,1,.55,.25],...MK.SERVICE_LIGHTS.map(([x,y,r,g,b])=>[x,-91.35,y*2.36,r,g,b])
        ])spill.sources.push([dx+x,dz+z,r,red,g,b,155]);
      }
    }
    for(const [name,r] of Object.entries(S))if(name!=='alley'&&!/^back-/.test(name)){const parts=name==='outskirtsEast'&&CT?root.VoidBackAlleys.minus(r,[CT.rangeStair.opening]):[r];for(const part of parts)ground('ncz-'+name,part,/^outskirts/.test(name)?gravel:asphalt,0,4);}
    // Street edges, outward normal pointing into the buildings, with gaps where another street joins.
    const edges=streetEdges();
    // A plane faces -z; turn it to face back into the street (away from its wall).
    const faceInto=n=>n[1]>0?0:n[1]<0?Math.PI:n[0]>0?Math.PI/2:-Math.PI/2;
    const shopSigns=[[['夜市','NIGHT MARKET'],['#ff5bd0','#7ff0ff']],[['龙面馆','DRAGON NOODLES'],['#ffcf5a','#ff5b5b']],[['电子','ELECTRONICS'],['#7ff0ff','#9b7bff']],[['药房','PHARMACY 24H'],['#6cff9e','#e8f0ff']],[['茶','TEA HOUSE'],['#ffb347','#ffe9c4']],[['TACOS · 24H'],['#ffb347','#ff5b5b']],[['RAMEN · BAR'],['#ff5bd0','#ffe9c4']],[['REPAIR · 修理'],['#7ff0ff','#ffcf5a']],[['LAUNDRY'],['#e8f0ff','#9b7bff']],[['BIO-CLINIC'],['#6cff9e','#e8f0ff']],[['CHAI · 茶'],['#ffb347','#ff8ad8']],[['NOODLES'],['#ffcf5a','#7ff0ff']]];
    const signSpots=[];let signIndex=0;
    // ---- Upgraded blocks: the purchased Cyberpunk City pack (CGTrader; licensed, kept out of the repository, see
    // docs/VOID_RUNNER_ASSET_LICENSES.md) ----
    // Where the pack's models are installed, a block's visible buildings and shopfronts come from them. Collision,
    // interactions, streets, signs and kiosks are unchanged; without the models the procedural block stays.
    // Models face +z as converted (tools/animation-pipeline/pack_to_glb.py); `yaw` turns them to face the street.
    const piece=(key,only,p,yaw)=>{if(dropped(key,p))return null;const n=modelInstance?.('ncz:'+key,target,only);if(!n)return null;n.position.set(...p);n.rotation.y=yaw;for(const m of n.getChildMeshes()){m.isPickable=false;m.receiveShadows=false;}return n;};
    const upgraded=[];
    // Block A (prototype, 2026-10-31): Main Street's west side across from the alley mouth. An apartment block over a
    // row of street stalls fronts the street from z -76.6 to -49.4, replacing two procedural plots.
    // Both files or neither: the building alone would leave the stall row empty (a first visit on a slow connection can
    // finish one in time and not the other; the late one is cached for the next visit).
    {const front=51,z0=-76.6,z1=-49.4,face=Math.PI/2,stallTop=4.65,both=!club&&['ncz:building5','ncz:storefronts'].every(id=>root.VoidAssets?.container?.(id)),
     b=both?piece('building5',null,[front-11.91/2,stallTop,(z0+z1)/2],face):null;
     if(b){upgraded.push({rect:[front-11.95,front,z0,z1],street:'main'});
      const stalls=[['Store1',3.73],['Store.001',3.57],['Store3',3.71],['StoreFurniture1.007',3.57],['Store.002',3.57],['Store3',3.71]],w=4.02,start=(z0+z1)/2-stalls.length*w/2;
      stalls.forEach(([name,depth],i)=>piece('storefronts',name,[front-depth/2,0,start+w*(i+.5)],face));
      // A fascia between the stall roofs and the building, and plain wall at both ends of the stall row.
      box('blockA-fascia',[.6,stallTop-4.2,z1-z0],[front-.3,4.2+(stallTop-4.2)/2,(z0+z1)/2],frame);
      for(const [a,c] of [[z0,start],[start+stalls.length*w,z1]])if(c-a>.05)box('blockA-end',[3.7,stallTop,c-a],[front-1.85,stallTop/2,(a+c)/2],shopfront);}}
    const upgradedAt=(x,z,m=0)=>upgraded.some(u=>inside(u.rect,x,z,m));
    // ---- Nightclub front (ncz-nightclub.js): the street wall of the club on Main Street's west side, with its doorway ----
    // The store row there is dropped; the club's own 1 m thick front takes its place. A shutter fills the doorway until the model has loaded.
    let clubShutter=null;
    if(club){upgraded.push({rect:club.RECT.slice(),street:'main'});
     const D=club.DOOR,R=club.RECT,front=mat('club-front','#596170',{rough:.59,metal:.22}),hot=glowMat('club-magenta','#ff3fb4',1.2),ice=glowMat('club-cyan','#38e8ff',1.1),
      z0=R[2]-.4,z1=R[3]+.4,h=8.4,wall=(id,a,b,y0,y1)=>box(id,[1,y1-y0,b-a],[R[1]-.5,(y0+y1)/2,(a+b)/2],front);
     front.albedoTexture=acg('metal-leaks-color');front.bumpTexture=acg('metal-leaks-normal');
     if(spill){
      spill.receivers.push(front);
      for(const side of [-1,1])spill.sources.push([R[1]+.32,D.z+side*1.56,5,.35,.86,1,175]);
      for(const z of [-64.2,-51.8])spill.sources.push([R[1]+.25,z,4.8,1,.19,.43,142]);
     }
     wall('club-front-south',z0,D.z-D.half,0,h);wall('club-front-north',D.z+D.half,z1,0,h);wall('club-front-lintel',D.z-D.half,D.z+D.half,D.height,h);
     // Folded louvres and recessed frame stay clear of both door leaves.
     const portal=modelInstance?.('ncz:marquee',parent);
     if(portal){
      portal.position.set(R[1],0,D.z);portal.rotationQuaternion=null;portal.rotation.y=-Math.PI/2;
      const coat=mat('club-casing','#a4a6ad',{rough:.53,metal:.26});
      if(spill)spill.receivers.push(coat);
      for(const mesh of portal.getChildMeshes().filter(m=>m.getTotalVertices())){
       const part=mesh.sourceMesh?mesh.sourceMesh.clone(mesh.name,mesh.parent,true):mesh;
       if(part!==mesh)mesh.dispose();
       part.material=coat;part.useVertexColors=true;part.hasVertexAlpha=false;part.isPickable=false;
      }
     }
     // Trim in the District's colours: cyan round the door, magenta up the front, a canopy over the pavement.
     for(const s of [-1,1])box('club-door-jamb',[.06,D.height,.12],[R[1]+.03,D.height/2,D.z+s*(D.half+.06)],ice);
     box('club-door-header',[.06,.12,D.half*2+.24],[R[1]+.03,D.height+.06,D.z],ice);
     for(const z of [-66.8,-64.2,-51.8,-49.6])box('club-strip',[.06,h-.8,.14],[R[1]+.03,h/2,z],hot);
     for(const y of [.3,h-.2])box('club-rail',[.06,.12,z1-z0-.4],[R[1]+.03,y,(z0+z1)/2],y<1?ice:hot);
     box('club-canopy',[1.7,.14,D.half*2+2.4],[R[1]+.85,D.height+.35,D.z],frame);box('club-canopy-light',[1.4,.05,D.half*2+2],[R[1]+.85,D.height+.26,D.z],hot);
     neon('club-sign',[club.NAME||'NIGHTCLUB'],['#eafcff'],8.4,2.6,[R[1]+.08,6.1,D.z],-Math.PI/2,'rgba(10,6,20,.92)');   // the club's name comes from ncz-nightclub.js (NAME), so it is changed in one place
     if(!spill)box('club-door-glow',[3,.02,D.half*2+3],[R[1]+1.6,.05,D.z],glowMat('club-spill','#ff3fb4',.22));
     // The entry passage (ncz-nightclub.js ENTRY): two walls, a ceiling, a floor runner, and an empty door frame at each end, lit by a strip in each colour.
     {const E=club.ENTRY,[ex0,,ez0,ez1]=E.rect,ex1=R[1]-1,len=ex1-ex0,mx=(ex0+ex1)/2,eh=E.height,lining=mat('club-entry','#343943',{rough:.52,metal:.21}),runner=mat('club-runner','#492539',{rough:.85,metal:.05});
      lining.bumpTexture=front.bumpTexture;runner.bumpTexture=asphalt.bumpTexture;
      if(spill){
       spill.receivers.push(lining,runner);
       spill.sources.push([mx,ez0,3.3,.95,.22,.52,116],[mx,ez1,3.3,.25,.67,1,116]);
      }
      for(const [z,s] of [[ez0-E.wall/2,-1],[ez1+E.wall/2,1]]){box('club-entry-wall',[len,eh+.3,E.wall],[mx,(eh+.3)/2,z],front);box('club-entry-lining',[len-.3,eh-.9,.04],[mx,(eh-.9)/2+.45,z-s*(E.wall/2+.02)],lining);box('club-entry-strip',[len-.4,.05,.05],[mx,eh-.25,z-s*(E.wall/2+.05)],s<0?hot:ice);box('club-entry-kick',[len-.3,.1,.05],[mx,.05,z-s*(E.wall/2+.03)],frame);}
      box('club-entry-ceiling',[len,.3,ez1-ez0+E.wall*2],[mx,eh+.15,D.z],front);box('club-entry-runner',[len+1,.02,ez1-ez0-.3],[mx+.5,.03,D.z],runner);
      for(const d of [E.doors.outer,E.doors.inner]){for(const s of [-1,1])box('club-entry-frame',[.16,eh,.14],[d.x,eh/2,d.z+s*(d.half-.07)],frame);box('club-entry-frame-head',[.16,.16,d.half*2],[d.x,eh-.08,d.z],frame);box('club-entry-threshold',[.2,.025,d.half*2-.28],[d.x,.035,d.z],mat('club-threshold','#3a3d42',{rough:.45,metal:.8}));}}
     clubShutter=box('club-shutter',[.1,D.height,D.half*2],[R[1]-.5,D.height/2,D.z],mat('club-shutter','#0d0b14',{rough:.5,metal:.9}),false);}
    /* (20 Nov 2026) The street-level advertisement screens no longer stand at the kerb (the owner: "they would be on the side of buildings ... They make the
       sidewalk feel crowded"; "a little smaller"; "a little less"): each hangs flat on the wall behind its old spot (ad-screens-data.js MOUNT), and a third of the
       street screens are thinned out where they bunch up (thin()). The random numbers run exactly as before; the screens and the awnings are built after the loop,
       the awning cut round each wall screen. */
    const awnings=[],kiosks=[],walls=[],shops=[];
    for(const e of edges){const ei=edges.indexOf(e);
     const wide=e.street==='avenue'||e.street==='main',ry=faceInto(e.n);
     // Sidewalk strip, storefronts, awnings and signs on the wide streets; facades on the rest.
     for(const {s,p,seg} of streetEdgeSegments(e)){
      const into=[-e.n[0],-e.n[1]],wall=[p[0]+e.n[0]*.05,p[1]+e.n[1]*.05];
      const pavementSpec=streetSidewalkSpec(e,p,seg);if(pavementSpec)slab(pavementSpec.size,pavementSpec.position);
      if(e.street==='pad')continue;
      // Ground-floor shopfronts: plain dark grey, lightly textured, for now (the owner, 2026-10-26). rand() still runs so the signs stay put.
      rand();const run=seg-1.5,face=new B.Vector4(0,0,run/3,1),edge=new B.Vector4(0,0,.05,1),up=upgradedAt(wall[0]+e.n[0]*.5,wall[1]+e.n[1]*.5);discard=up;
      // A back alley's mouth (ncz-backalleys.js) cuts the row: the panel and the awning are drawn either side of it; no sign, wall advert or kiosk in front of it (the random numbers run as before).
      const mo=!!BA&&!!BA.mouthAt(p[0],p[1],1.4,1),A0=e.n[0]?p[1]:p[0],cut=(h,m)=>BA?BA.cutRun(e.n[0]?'x':'z',e.n[0]?e.a[0]:e.a[1],A0-h/2,A0+h/2,m):[[A0-h/2,A0+h/2]];
      for(const [a0,a1] of cut(run,.05)){const r=a1-a0,c=(a0+a1)/2,fc=r===run?face:new B.Vector4(0,0,r/3,1);add(B.MeshBuilder.CreateBox('storefront',{width:e.n[0]?.1:r,height:3,depth:e.n[0]?r:.1,faceUV:e.n[0]?[edge,edge,fc,fc,edge,edge]:[fc,fc,edge,edge,edge,edge],wrap:true},scene),shopfront,e.n[0]?[wall[0],1.6,c]:[c,1.6,wall[1]]);}
      awnings.push({e,ei,p,into,up,parts:cut(seg-1.2,.3)});discard=false;let signed=false;
      if(wide&&rand()<.55&&!(club&&up)&&!mo){signed=true;const [lines,colors]=shopSigns[signIndex++%shopSigns.length];neon('shop-sign-'+signIndex,lines,colors,2.4,4.4,[p[0]+into[0]*.25,5.2,p[1]+into[1]*.25],ry);signSpots.push({c:colors[0],f:{x:p[0]+e.n[0]*.12,z:p[1]+e.n[1]*.12,tx:e.n[0]?0:1,tz:e.n[0]?1:0,nx:-e.n[0],nz:-e.n[1]}});}
      if(wide&&rand()<.35&&!(discard=up||mo)){const bw=5.5+rand()*2,bp=[p[0]+into[0]*.3,10+rand()*2.5,p[1]+into[1]*.3],id=nextAd();if(BA){const [x,z]=BA.clearFace(bp[0],bp[2],bw/2,.2);bp[0]=x;bp[2]=z;}/* the whole board on wall, none over an alley mouth (20 Nov 2026) */if(id==='function')billboard(bw,bp,ry,id);else walls.push({kind:'wall',id,w:bw,p:bp,ry,side:ei});}
      if(wide&&!mo&&!(club&&up))shops.push({ei,p,signed,seg,k:Math.round(s/7)});
      discard=false;if(wide&&rand()<.4&&!(club&&up)&&!mo)kiosks.push({kind:'kiosk',id:nextAd(),e,ei,p,into,ry,signed,seg,k:Math.round(s/7)});}
    }
    // Where each street-level screen hangs: beside the shop sign, clear of the street doors (apartments.js doors(): flats at the shopfronts' ends, offices and shops
    // in their middles); none where nothing fits. Then the thinning, over the screens that may stand where they are (the location table, the checkpoints).
    const wallScreens=[];
    {const AD=root.VoidAdData,M=AD&&AD.MOUNT,QV=root.VoidQuarters,gates=(QV&&QV.GATES)||[],doorList=(root.VoidApartments&&root.VoidApartments.doors&&root.VoidApartments.doors())||[];
     const may=(x,z)=>{if(!AD||!QV||!QV.quarterAt)return true;const q=QV.quarterAt(x,z);return !!q&&AD.allowed(q,x,z,gates);},mounts=[];
     // its own shopfront first; where nothing fits there, the next shopfront along either way that has no screen yet (the nearest suitable wall)
     const taken=new Set(),hang=(k,sh)=>{const {e,into}=k,p=sh.p,A0=e.n[0]?p[1]:p[0],doors=doorList.filter(d=>d.n&&d.n[0]===e.n[0]&&d.n[1]===e.n[1]&&Math.abs(e.n[0]?d.x-p[0]:d.z-p[1])<.5).map(d=>(e.n[0]?d.z:d.x)-A0);
      const o=M?AD.mountOffset({sign:sh.signed,doors,half:sh.seg/2-.2}):0;if(o===null||o===undefined)return null;const w=M?M.w:1.2,h=M?M.h:1.8,out=M?M.out:.3,y=(M?M.bottom:2.8)+h/2;
      const at=[p[0]+(e.n[0]?0:o)+into[0]*out,y,p[1]+(e.n[0]?o:0)+into[1]*out];if(BA&&BA.faceMouths(at[0],at[2],w/2,.2).length)return null;   // never over an alley mouth (20 Nov 2026): the next shopfront along
      return {...k,p,o,w,h,a:A0+o,at};};
     for(const k of kiosks){const near=[0,-1,1,-2,2].map(d=>shops.find(sh=>sh.ei===k.ei&&sh.k===k.k+d)).filter(Boolean);
      for(const sh of near){const key=sh.ei+':'+sh.k;if(taken.has(key))continue;const m=hang(k,sh);if(!m)continue;taken.add(key);mounts.push(m);break;}}
     // each quarter keeps two thirds of the screens it had (counted before any could not be hung), thinned on its own so no quarter is left bare
     const qOf=(x,z)=>(QV&&QV.quarterAt&&QV.quarterAt(x,z))||'?',list=[...walls.map(w=>({...w,x:w.p[0],y:w.p[1],z:w.p[2]})),...mounts.filter(m=>m.id!=='function').map(m=>({...m,src:m,x:m.at[0],y:m.at[1],z:m.at[2]}))].filter(c=>may(c.x,c.z)),kept=list.map(()=>!AD||!AD.thin);
     if(AD&&AD.thin){const had={};for(const c of walls)if(may(c.p[0],c.p[2]))had[qOf(c.p[0],c.p[2])]=(had[qOf(c.p[0],c.p[2])]||0)+1;for(const k of kiosks){const x=k.p[0]+k.into[0]*.3,z=k.p[1]+k.into[1]*.3;if(k.id!=='function'&&may(x,z))had[qOf(x,z)]=(had[qOf(x,z)]||0)+1;}
      for(const q of new Set(list.map(c=>qOf(c.x,c.z)))){const idx=list.map((c,i)=>qOf(c.x,c.z)===q?i:-1).filter(i=>i>=0),sub=AD.thin(idx.map(i=>list[i]),AD.KEEP_SHARE,Math.min(idx.length,Math.round((had[q]||0)*AD.KEEP_SHARE)));idx.forEach((i,n)=>{kept[i]=sub[n];});}}
     list.forEach((c,i)=>{if(!kept[i])return;if(c.kind==='wall'){if(adScreens)adScreens.wall(c.w,c.p,c.ry);else billboard(c.w,c.p,c.ry,c.id);return;}c.src.hung=true;});
     for(const m of mounts){if(!(m.hung||m.id==='function'))continue;wallScreens.push(m);
      if(adScreens&&m.id!=='function'){adScreens.mount(m.at,m.ry);continue;}
      // a poster in the same frame where there is no screen (The Function's silent civic notice keeps its poster)
      const f=box('wall-poster-frame',m.e.n[0]?[.2,m.h+.24,m.w+.24]:[m.w+.24,m.h+.24,.2],[m.at[0]+m.e.n[0]*.12,m.at[1],m.at[2]+m.e.n[1]*.12],frame);void f;plane('wall-poster',m.w,m.h,m.at,adMat(m.id),m.ry);}}
    // The awnings, cut round the screens that hang behind them.
    for(const aw of awnings){discard=aw.up;const e=aw.e,p=aw.p,into=aw.into,holes=wallScreens.filter(m=>m.ei===aw.ei).map(m=>[m.a-m.w/2-.2,m.a+m.w/2+.2]);
     for(const [b0,b1] of aw.parts){let parts=[[b0,b1]];for(const [h0,h1] of holes)parts=parts.flatMap(([u,v])=>h1<=u||h0>=v?[[u,v]]:[[u,Math.min(v,h0)],[Math.max(u,h1),v]]).filter(([u,v])=>v-u>.25);
      for(const [a0,a1] of parts){const c=(a0+a1)/2;box('awning',e.n[0]?[1.2,.12,a1-a0]:[a1-a0,.12,1.2],e.n[0]?[p[0]+into[0]*.6,3.4,c]:[c,3.4,p[1]+into[1]*.6],frame);}}}
    discard=false;
    adScreens?.extras();
    // The centre dashes stop at the crosswalks and their stop lines (crosswalks.js, 20 Nov 2026).
    const XWK=typeof module!=='undefined'?require('./crosswalks.js'):root.VoidCrosswalks,dash=(x,z)=>!XWK?.skipMark?.(x,z);
    for(const [x0,x1,z] of [[2,152,-12.5]])for(let x=x0+4;x<x1-2;x+=6)if(dash(x,z))box('lane-mark',[2.6,.02,.18],[x,.02,z],glowMat('lane','#d7c06a',.55));
    for(let z=-120;z<-22;z+=6)if(dash(61,z))box('lane-mark',[.18,.02,2.6],[61,.02,z],glowMat('lane','#d7c06a',.55));
    for(let z=-136;z>-216;z-=6)if(dash(61,z))box('lane-mark',[.18,.02,2.6],[61,.02,z],glowMat('lane','#d7c06a',.55));
    // The avenue runs on into the wider city: its ends open onto the expansion streets (streets.avenueWest / avenueEast).
    // Landing pad: the Kestrel, pad lights, a low wall and the landing terminal.
    box('landing-pad',[18,.12,16],[24,.06,-96],mat('pad','#26262c',{rough:.6,metal:.4}));
    for(const [x,z] of [[15.4,-103.6],[32.6,-103.6],[15.4,-88.4],[32.6,-88.4]])cyl('pad-light',.2,.14,[x,.14,z],amber,true,8);
    for(let i=0;i<4;i++)box('pad-stripe',[18,.02,.25],[24,.13,-104+i*5.3],glowMat('pad-stripe','#f2b33d',.35));
    // New campaigns have no ship yet (shipAccess 'none'), so the pad stays empty until a mission grants one.
    const requestShip=padShipRequest(state,QK,shipModel,parent);
    requestShip();
    box('terminal-base',[.9,1.3,.6],[35.6,.65,-103],frame);plane('terminal-screen',.8,.55,[35.28,1.45,-103],texMat('landing-terminal',texture('landing-terminal',256,176,(g,W,H)=>{g.fillStyle='#04080e';g.fillRect(0,0,W,H);g.fillStyle='#7ff0ff';g.font='bold 22px monospace';g.fillText('LANDING',20,40);g.fillText('TERMINAL',20,66);g.fillStyle='#ffb347';g.font='15px monospace';g.fillText('PAD 01 · LANDING',20,104);g.fillText('PARKING: THE FUNCTION',20,128);g.fillText('[E] CONNECT',20,156);}),{glow:true}),-Math.PI/2);
    // Puddles: glossy dark water that catches the haze and the lights, not black holes.
    const puddle=new B.StandardMaterial('ncz-puddle',scene);puddle.diffuseColor=new B.Color3(.02,.03,.04);puddle.specularColor=new B.Color3(.7,.8,.9);puddle.specularPower=180;puddle.emissiveColor=new B.Color3(.05,.1,.115);puddle.alpha=.82;owned.push(puddle);
    for(let i=0;i<14;i++){const r=Object.values(S)[i%5],x=r[0]+rand()*(r[1]-r[0]),z=r[2]+rand()*(r[3]-r[2]);const p=add(B.MeshBuilder.CreateDisc('puddle',{radius:.8+rand()*1.4,tessellation:18},scene),puddle,[x,.025,z]);p.rotation.x=Math.PI/2;p.scaling.y=.55;}
    // The Function's banner over the avenue where the main street meets it.
    neon('function-banner',['THE FUNCTION WATCHES OVER YOU','功能 · 秩序 · 利润'],['#e8f0ff','#ff4a4a'],16,2.6,[61,16,-4.6],0);
    // Batched geometry: thousands of windows, AC units, parapets and roof parts written straight into one mesh per
    // material instead of one mesh each, so entering NeoChinatown stays quick. Same convention as a Babylon plane:
    // a quad turned by r about y faces (-sin r, 0, -cos r).
    const batches=new Map();
    function quadAt(m,c,ax,ay,n,w,h,us=1,vs=1){if(discard||QK&&!QT.keepBuilding(QK,c[0],c[2]))return;let b=batches.get(m);if(!b)batches.set(m,b={p:[],n:[],u:[],i:[]});const k=b.p.length/3;for(const [sx,sy,u,vv] of [[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]]){b.p.push(c[0]+(ax[0]*sx*w+ay[0]*sy*h)/2,c[1]+(ax[1]*sx*w+ay[1]*sy*h)/2,c[2]+(ax[2]*sx*w+ay[2]*sy*h)/2);b.n.push(...n);b.u.push(u*us,vv*vs);}b.i.push(k,k+1,k+2,k,k+2,k+3);}
    const quad=(m,c,w,h,r,us,vs)=>quadAt(m,c,[Math.cos(r),0,-Math.sin(r)],[0,1,0],[-Math.sin(r),0,-Math.cos(r)],w,h,us,vs);
    // tile: metres one copy of the texture covers ([across, up]); without it a face shows the texture once.
    function cuboid(m,[sx,sy,sz],[x,y,z],tile){const [tw,th]=tile||[sx,sy],us=a=>tile?a/tw:1,vs=tile?sy/th:1;quad(m,[x,y,z-sz/2],sx,sy,0,us(sx),vs);quad(m,[x,y,z+sz/2],sx,sy,Math.PI,us(sx),vs);quad(m,[x+sx/2,y,z],sz,sy,-Math.PI/2,us(sz),vs);quad(m,[x-sx/2,y,z],sz,sy,Math.PI/2,us(sz),vs);quadAt(m,[x,y+sy/2,z],[1,0,0],[0,0,1],[0,1,0],sx,sz);quadAt(m,[x,y-sy/2,z],[1,0,0],[0,0,-1],[0,-1,0],sx,sz);}
    const bbox=(name,size,p,m)=>cuboid(m,size,p);
    // ---- Old neighbourhood (foreground): weathered low-rise blocks under the megacity (the owner's references, 2026-10-27) ----
    // Corrugated steel, old concrete and leaking plate (ambientCG, CC0), small lit windows, wall AC units, balconies and
    // pipes, and roofs cluttered with tanks, AC units, antennas and dishes. Boxes on the old plots: collision is unchanged.
    const old=[['corrugated-rust',.6,4,.2],['corrugated-green',.6,4,.17],['corrugated-blue',.7,4,.24],['concrete-old',.7,6,.26],['concrete-mold',.72,6,.26],['metal-leaks',.72,5,.26]].map(([n,tint,tile,haze])=>{const m=new B.StandardMaterial('ncz-old-'+n,scene);m.diffuseTexture=acg(n+'-color');m.bumpTexture=acg(n+'-normal');m.diffuseColor=new B.Color3(tint,tint,tint*1.1);m.specularColor=new B.Color3(.05,.05,.06);m.metadata={tile};
     // A dimmed copy of the texture glows faintly, as if lit by the city's haze, so the weathering reads in the dark.
     const e=m.diffuseTexture.clone();e.level=haze;m.emissiveTexture=e;textures.push(e);owned.push(m);return m;});
    // Windows: a dark frame with glass, or a warm or cool room seen through blinds.
    const windowTex=(name,c)=>texture('window-'+name,64,96,(g,W,H)=>{g.fillStyle='#07090c';g.fillRect(0,0,W,H);g.fillStyle=c||'#10161d';g.fillRect(5,5,W-10,H-10);if(c){g.fillStyle='rgba(0,0,0,.38)';for(let y=9;y<H-6;y+=7)g.fillRect(5,y,W-10,2);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(W/2-1,5,2,H-10);g.fillRect(5,H*.55,W-10,3);}else{g.fillStyle='rgba(120,170,200,.10)';g.fillRect(9,9,9,H-18);}});
    const windowLit=[['warm','#d9894a'],['lamp','#e8b878'],['cyan','#4fb8cc'],['pink','#c45a9a'],['tv','#8fd0b0']].map(([n,c])=>texMat('window-'+n,windowTex(n,c),{glow:true})),windowDark=texMat('window-dark',windowTex('dark',null));
    const faceRot=(nx,nz)=>nz<0?0:nz>0?Math.PI:nx>0?-Math.PI/2:Math.PI/2;
    // A facade: start corner (x, z), direction along it (tx, tz), length, outward normal (nx, nz).
    const faceOf=(x0,x1,z0,z1,side)=>({s:{x:x0,z:z0,tx:1,tz:0,len:x1-x0,nx:0,nz:-1},n:{x:x0,z:z1,tx:1,tz:0,len:x1-x0,nx:0,nz:1},w:{x:x0,z:z0,tx:0,tz:1,len:z1-z0,nx:-1,nz:0},e:{x:x1,z:z0,tx:0,tz:1,len:z1-z0,nx:1,nz:0}})[side];
    const onFace=(f,s,y,out=.05)=>[f.x+f.tx*s+f.nx*out,y,f.z+f.tz*s+f.nz*out];
    const roofTar=mat('roof-tar','#3a3b42',{rough:.95,metal:0});roofTar.albedoTexture=acg('road-cracked-color');
    // A roof skin just above a building's top, its texture repeating every 8 m.
    const roofTop=(x0,x1,z0,z1,h)=>quadAt(roofTar,[(x0+x1)/2,h+.02,(z0+z1)/2],[1,0,0],[0,0,1],[0,1,0],x1-x0,z1-z0,(x1-x0)/8,(z1-z0)/8);
    const paintedWalls=new Map(),serviceWalls=new Map(),litMurals=new Map();
    let laneInk,laneBlank;
    function wallAt(x0,x1,z0,z1,source){
      const painted=murals.some(({x,z,nx,nz,width})=>nx?
        Math.abs(x-(nx>0?x1:x0))<.42&&z+width/2>z0&&z-width/2<z1:
        Math.abs(z-(nz>0?z1:z0))<.42&&x+width/2>x0&&x-width/2<x1);
      const service=spill&&QK==='far-south'&&(
        (x1>=MK.ALLEY[0]&&x0<=MK.LANE[1]&&z0<MK.LANE[3]+2&&z1>MK.ALLEY[2]-2)||
        westServiceWall(x0,x1,z0,z1));
      if(!painted&&!service)return source;
      const cache=painted?(service?litMurals:paintedWalls):serviceWalls;
      if(painted&&!laneInk){
        const path='assets/textures/ncz/lanes.webp';
        laneInk=new B.Texture(base?new URL(path,base).href:path,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE);
        laneInk.wrapU=laneInk.wrapV=B.Texture.CLAMP_ADDRESSMODE;laneInk.anisotropicFilteringLevel=4;
        laneBlank=B.RawTexture.CreateRGBATexture(new Uint8Array(4),1,1,scene,false,false);
        textures.push(laneInk,laneBlank);
      }
      if(!cache.has(source)){
        const m=new B.PBRMaterial((service?'ncz-service-':'ncz-painted-')+source.name.slice(8),scene);
        m.albedoTexture=source.diffuseTexture;m.bumpTexture=source.bumpTexture;
        m.albedoColor=source.diffuseColor.scale(1.05);m.metadata=source.metadata;
        const concrete=source.name.includes('concrete');
        m.roughness=concrete?.88:.71;m.metallic=concrete?0:.065;
        m.maxSimultaneousLights=4;m.environmentIntensity=.7;
        if(painted)paintBrick(B,m,laneInk,laneBlank,murals);
        if(service)spill.receivers.push(m);
        cache.set(source,m);owned.push(m);
      }
      return cache.get(source);
    }
    function oldBox(x0,x1,z0,z1,y0,h,k){roofTop(x0,x1,z0,z1,y0+h);const w=x1-x0,d=z1-z0,m=y0?old[k%old.length]:wallAt(x0,x1,z0,z1,old[k%old.length]),t=m.metadata.tile,side=a=>new B.Vector4(0,0,a/t,h/t),cap=new B.Vector4(0,0,w/6,d/6);return add(B.MeshBuilder.CreateBox('old-building',{width:w,height:h,depth:d,faceUV:[side(w),side(w),side(d),side(d),cap,cap],wrap:true},scene),m,[(x0+x1)/2,y0+h/2,(z0+z1)/2]);}
    function facadeDetail(f,h,first=5.6){
     const cols=Math.floor((f.len-1.2)/2.6),floors=Math.floor((h-first-.6)/3.2)+1;if(cols<1||floors<1)return;const pad=(f.len-cols*2.6)/2,ry=faceRot(f.nx,f.nz),along=f.tx!==0;
     for(let fl=0;fl<floors;fl++)for(let c=0;c<cols;c++){const s=pad+1.3+c*2.6,y=first+fl*3.2;if(rand()<.1)continue;
      const fe=!!BA&&(()=>{const q=onFace(f,s,y);return BA.ESCAPES.some(e=>Math.abs(q[0]-e.x)<2.2&&Math.abs(q[2]-e.z)<2.2&&y<BA.ESC.H*2+2.6);})();   // a fire escape's landings and windows stand here (ncz-backalleys.js): no window, AC unit or balcony of the plot's own
      const lit=rand()<.34,wm=lit?windowLit[Math.floor(rand()*windowLit.length)]:windowDark;if(!fe)quad(wm,onFace(f,s,y),1.1,1.4,ry);
      if(rand()<.14){if(!fe)bbox('wall-ac',along?[.85,.6,.5]:[.5,.6,.85],onFace(f,s,y-1.1,.28),pipe);}
      else if(rand()<.05&&fl>0&&!fe){bbox('balcony',along?[2.2,.12,1]:[1,.12,2.2],onFace(f,s,y-.85,.5),frame);bbox('balcony-rail',along?[2.2,.9,.05]:[.05,.9,2.2],onFace(f,s,y-.4,.98),frame);}}
     if(f.len>6){bbox('downpipe',[.14,h,.14],onFace(f,f.len*(.1+rand()*.8),h/2,.12),rust);if(rand()<.6)bbox('conduit',along?[f.len*.6,.08,.08]:[.08,.08,f.len*.6],onFace(f,f.len/2,first-1.6,.1),frame);}
    }
    function roofClutter(x0,x1,z0,z1,h){const w=x1-x0,d=z1-z0,at=()=>[x0+w*(.2+rand()*.6),z0+d*(.2+rand()*.6)];
     bbox('parapet',[w,.6,.2],[(x0+x1)/2,h+.3,z0+.1],concrete);bbox('parapet',[w,.6,.2],[(x0+x1)/2,h+.3,z1-.1],concrete);bbox('parapet',[.2,.6,d],[x0+.1,h+.3,(z0+z1)/2],concrete);bbox('parapet',[.2,.6,d],[x1-.1,h+.3,(z0+z1)/2],concrete);
     for(let i=0,n=1+Math.floor(rand()*3);i<n;i++){const [x,z]=at();bbox('roof-ac',[1.6,1.1,1.2],[x,h+.55,z],pipe);bbox('roof-ac-grille',[1,.04,.9],[x,h+1.12,z],frame);}
     if(rand()<.5){const [x,z]=at();cyl('water-tank',1.1,2.2,[x,h+1.75,z],rust,true,12);for(const [dx,dz] of [[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])bbox('tank-leg',[.1,.65,.1],[x+dx,h+.33,z+dz],frame);}
     if(rand()<.55){const [x,z]=at(),mh=4+rand()*7;bbox('antenna',[.1,mh,.1],[x,h+mh/2,z],frame);for(let k=1;k<=3;k++)bbox('antenna-bar',[1.5-k*.35,.04,.04],[x,h+mh*(.5+k*.14),z],frame);bbox('antenna-light',[.15,.15,.15],[x,h+mh+.05,z],red);}
     if(rand()<.45){const [x,z]=at(),dish=add(B.MeshBuilder.CreateSphere('dish',{diameter:1.6,segments:8,slice:.5,sideOrientation:B.Mesh.DOUBLESIDE},scene),metal,[x,h+1.5,z]);dish.rotation.x=-1.1;dish.rotation.y=rand()*6.28;bbox('dish-post',[.1,1.1,.1],[x,h+.55,z],frame);}
     if(rand()<.35&&w>6&&d>6){const sw=w*(.3+rand()*.2),sd=d*(.3+rand()*.2),[x,z]=at();oldBox(x-sw/2,x+sw/2,z-sd/2,z+sd/2,h,2.6+rand()*1.8,Math.floor(rand()*3));}
    }
    // An old building on a plot: body, windows and wall clutter on the faces that show, roof clutter on top.
    function lowrise(x0,x1,z0,z1,h,k,faces,first){if(x1-x0<.5||z1-z0<.5)return;if(!faces.length){const m=old[k%old.length];cuboid(m,[x1-x0,h,z1-z0],[(x0+x1)/2,h/2,(z0+z1)/2],[m.metadata.tile,m.metadata.tile]);roofTop(x0,x1,z0,z1,h);if(!low&&rand()<.7)roofClutter(x0,x1,z0,z1,h);return;}oldBox(x0,x1,z0,z1,0,h,k);for(const side of faces)facadeDetail(faceOf(x0,x1,z0,z1,side),h,first);if(faces.length&&(!low||rand()<.5))roofClutter(x0,x1,z0,z1,h);}
    // Ground under the whole city out to the horizon, just below the streets. Without it, every gap between buildings, the
    // strip at the foot of each wall and the land past the outer ring showed straight through to the sky (the owner, 2026-10-27).
    {const c=[(cityBox[0]+cityBox[1])/2,(cityBox[2]+cityBox[3])/2],ground0=mat('city-ground','#1c1d22',{rough:.92,metal:.05});ground0.albedoTexture=acg('road-cracked-color');
     // (20 Nov 2026) cut open where the back alleys' stairwells go down to the tunnels (ncz-backalleys.js UNDERGROUND_ENTRANCES): the alleys' own floor covers every seam.
     for(const r of (BA&&BA.minus?BA.minus([c[0]-1400,c[0]+1400,c[1]-1400,c[1]+1400],[...BA.UNDERGROUND_ENTRANCES.map(u=>u.inner),CT.rangeStair.opening]):[[c[0]-1400,c[0]+1400,c[1]-1400,c[1]+1400]]))ground('city-ground',r,ground0,-.03,12);}
    // Every city block between the streets is built up in plots of up to 12 m, set back 0.35 m from the street so the
    // storefronts stay in front. Plots on the avenue and the main street are taller; nothing you can't walk into looks open.
    const openNear=(x0,x1,z0,z1)=>[...Object.values(S),...Object.values(footprints)].some(([a,b,c,d])=>x0<b&&x1>a&&z0<d&&z1>c);
    const onWide=(x0,x1,z0,z1)=>[S.avenue,S.main].some(([a,b,c,d])=>x0-.6<b&&x1+.6>a&&z0-.6<d&&z1+.6>c);
    /* (20 Nov 2026) STABLE PLOTS. Each plot draws its random numbers from its own seed, made from where it stands (plotSeed), and its height follows a smooth
       field over the city (heightField: neighbours step by a floor or two, the odd one stands a floor taller; 4 to 7 floors on the Avenue and Main Street), whole floors only so the roof sits just over the top row of
       windows. Cutting or adding a street (as the back alleys did) now changes only the plots it touches, and after the last plot the city's shared sequence
       carries on from the number it always had (PLOTS_AFTER), so the outer ring, the skyline and the District alley never move either. */
    const plotSeed=(a,b,c,e)=>{let h=2166136261;for(const v of [a,b,c,e]){h^=Math.round(v*10)&0xffff;h=Math.imul(h,16777619);h^=(Math.round(v*10)>>16)&0xffff;h=Math.imul(h,16777619);}return (h>>>0)%2147483645+1;};
    const heightField=(x,z)=>{const C=17,ix=Math.floor(x/C),iz=Math.floor(z/C),fx=x/C-ix,fz=z/C-iz,sm=t=>t*t*(3-2*t),cor=(i,j)=>{let h=Math.imul(i+7919,374761393)^Math.imul(j+104729,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;},u=sm(fx),w=sm(fz);
     return (cor(ix,iz)*(1-u)+cor(ix+1,iz)*u)*(1-w)+(cor(ix,iz+1)*(1-u)+cor(ix+1,iz+1)*u)*w;};
    const PLOTS_AFTER=low?1634099689:1765692445,plots=[];
    for(const s of cityBlocks){const [cx,,cz]=s.position,[w,,d]=s.size,X0=cx-w/2,Z0=cz-d/2,nx=Math.ceil(w/12),nz=Math.ceil(d/12),I=.12,E=.3;
     for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let x0=X0+w*i/nx,x1=X0+w*(i+1)/nx,z0=Z0+d*j/nz,z1=Z0+d*(j+1)/nz;const faces=[];
      // A side is set back only where open ground really runs along it (`along`: the same test with the side's two ends left out). A street that merely touches a corner
      // still marks the side as a face, as it always did (so the seeded sequence, and with it every sign and window, stays where it was), but no longer pulls the wall in:
      // two neighbouring plots each pulled in 0.12 m left a 0.24 m slit between them, open from the street to whatever was behind (found by the gap check, 16 Nov 2026).
      const [a,b,c,e]=[x0,x1,z0,z1],sx=Math.min(E,(b-a)/3),sz=Math.min(E,(e-c)/3);if(openNear(a-E,a,c,e)){if(openNear(a-E,a,c+sz,e-sz))x0+=I;faces.push('w');}if(openNear(b,b+E,c,e)){if(openNear(b,b+E,c+sz,e-sz))x1-=I;faces.push('e');}if(openNear(a,b,c-E,c)){if(openNear(a+sx,b-sx,c-E,c))z0+=I;faces.push('s');}if(openNear(a,b,e,e+E)){if(openNear(a+sx,b-sx,e,e+E))z1-=I;faces.push('n');}
      const wide=onWide(a,b,c,e);discard=upgradedAt((a+b)/2,(c+e)/2);seed=plotSeed(a,b,c,e);const hf=heightField((a+b)/2,(c+e)/2),bump=rand()<.18?1:0,signed=!!root.VoidRooftopSigns?.under?.(a,b,c,e),ph=signed?7.4+7*3.2+1.5:wide?7.4+(3+Math.min(2,Math.floor(hf*3))+bump)*3.2+1.5:4.6+(1+Math.min(2,Math.floor(hf*3))+bump)*3.2+1.5,pk=i+j*2+s.id.length;if(!discard)plots.push({x0:a,x1:b,z0:c,z1:e,h:ph});lowrise(x0,x1,z0,z1,ph,pk,faces,wide?7.4:4.6);
      // Where a side was set back but open ground runs along only PART of it (the rest is against a neighbouring plot), the set-back strip is filled over that rest,
      // so no 0.12 m slit is left between the two buildings. Same material and height as the plot; no random numbers are drawn.
      {const rest=(lo,hi,alongX,s0,s1)=>{let parts=[[lo,hi]];for(const [oa,ob,oc,od] of [...Object.values(S),...Object.values(footprints)]){const [l0,l1,f0,f1]=alongX?[oa,ob,oc,od]:[oc,od,oa,ob];if(!(s0<f1&&s1>f0))continue;parts=parts.flatMap(([p0,p1])=>l1<=p0||l0>=p1?[[p0,p1]]:[[p0,Math.min(p1,l0)],[Math.max(p0,l1),p1]]).filter(([u,v])=>v-u>.02);}return parts;},
        m=old[pk%old.length],t=m.metadata.tile,strip=(fx0,fx1,fz0,fz1)=>{const w=fx1-fx0,d=fz1-fz0,side=q=>new B.Vector4(0,0,q/t,ph/t),cap=new B.Vector4(0,0,.01,.01);add(B.MeshBuilder.CreateBox('old-building',{width:w,height:ph,depth:d,faceUV:[side(w),side(w),side(d),side(d),cap,cap],wrap:true},scene),m,[(fx0+fx1)/2,ph/2,(fz0+fz1)/2]);};
       if(x0>a)for(const [p0,p1] of rest(c,e,false,a-E,a))strip(a,x0,p0,p1);if(x1<b)for(const [p0,p1] of rest(c,e,false,b,b+E))strip(x1,b,p0,p1);
       if(z0>c)for(const [p0,p1] of rest(a,b,true,c-E,c))strip(p0,p1,c,z0);if(z1<e)for(const [p0,p1] of rest(a,b,true,e,e+E))strip(p0,p1,z1,e);}}}
    discard=false;seed=PLOTS_AFTER;
    // The rooftop letter signs (ncz-rooftop-signs.js, 20 Nov 2026): one per quarter, standing on these plots' roofs; no random numbers of the city's.
    const rooftop=root.VoidRooftopSigns&&wantStreet?root.VoidRooftopSigns.build({B,scene,parent:target,quality,quarter:QK,plots,keep:(x,z)=>!QK||QT.keepBuilding(QK,x,z),textures,owned}):null;
    // The outer ring: older mid-rise blocks all round the city's edge (cityBox), facing inward.
    {const [X0,X1,Z0,Z1]=cityBox,ring=[[X0-24,X1+24,Z1,Z1+18,'s'],[X0-24,X1+24,Z0-18,Z0,'n'],[X0-24,X0,Z0,Z1,'e'],[X1,X1+24,Z0,Z1,'w']];
     ring.forEach(([x0,x1,z0,z1,face],k)=>{const along=x1-x0>z1-z0,n=Math.ceil((along?x1-x0:z1-z0)/14);for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,r=along?[x0+(x1-x0)*a,x0+(x1-x0)*b,z0,z1]:[x0,x1,z0+(z1-z0)*a,z0+(z1-z0)*b];lowrise(...r,26+rand()*20,i+k,[face],8);}});}

    // ---- The city in between: plain lit blocks from the outer ring out to the megacity, seen from a taxi or a roof ----
    {const [X0,X1,Z0,Z1]=cityBox,c=[(X0+X1)/2,(Z0+Z1)/2],R=low?280:300;
     for(let x=c[0]-R;x<c[0]+R;x+=26)for(let z=c[1]-R;z<c[1]+R;z+=26){if(Math.hypot(x+13-c[0],z+13-c[1])>R||x+26>X0-44&&x<X1+44&&z+26>Z0-40&&z<Z1+40)continue;
      const w=18+rand()*6,d=18+rand()*6,h=18+rand()*48,m=windowMats[Math.floor(rand()*3)];cuboid(m,[w,h,d],[x+13,h/2,z+13],m.metadata.tile);roofTop(x+13-w/2,x+13+w/2,z+13-d/2,z+13+d/2,h);}}
    // ---- The megacity (background): enormous lit towers far beyond the old blocks ----
    // Two rings of night towers (ambientCG facades) with set-back crowns, giant ad screens, light strips and beacons.
    // No collision; the haze fades them with distance. One thinner ring on low quality.
    const screens=[],skyCentre=[(cityBox[0]+cityBox[1])/2,(cityBox[2]+cityBox[3])/2],sky=low?[[30,290,370,100,260]]:[[44,290,370,110,320],[58,400,560,220,620]];
    sky.forEach(([n,r0,r1,h0,h1],ring)=>{for(let i=0;i<n;i++){const a=(i+rand()*.7)/n*Math.PI*2,r=r0+rand()*(r1-r0),dir=[Math.sin(a),Math.cos(a)],perp=[Math.cos(a),-Math.sin(a)],x=skyCentre[0]+dir[0]*r,z=skyCentre[1]+dir[1]*r,w=18+rand()*26,d=18+rand()*26,h=h0+rand()*(h1-h0),k=i*7+ring;
      const m=windowMats[k%3],[tw,th]=m.metadata.tile,side=q=>new B.Vector4(0,0,q/tw,h/th),cap=new B.Vector4(0,0,.01,.01);
      add(B.MeshBuilder.CreateBox('skyline',{width:w,height:h,depth:d,faceUV:[side(w),side(w),side(d),side(d),cap,cap],wrap:true},scene),m,[x,h/2,z]).rotation.y=a;
      // A set-back crown or a spire on some.
      if(rand()<.45){const cw=w*(.45+rand()*.25),ch=h*(.08+rand()*.12);add(B.MeshBuilder.CreateBox('skyline-crown',{width:cw,height:ch,depth:d*.6,faceUV:[side(cw),side(cw),side(d*.6),side(d*.6),cap,cap],wrap:true},scene),m,[x,h+ch/2,z]).rotation.y=a;if(rand()<.6){const sh=20+rand()*50;cyl('skyline-spire',.6,sh,[x,h+ch+sh/2,z],frame,true,6);box('skyline-beacon',[1.2,1.2,1.2],[x,h+ch+sh,z],red);}}
      else box('skyline-beacon',[1.4,1.4,1.4],[x,h+.7,z],red);
      // Light strips down the corners that face the neighbourhood.
      if(rand()<.4){const c=[magenta,cyan,violet][Math.floor(rand()*3)];for(const sgn of [-1,1]){const p=[x+perp[0]*sgn*w/2-dir[0]*d/2,z+perp[1]*sgn*w/2-dir[1]*d/2];box('skyline-strip',[.9,h*.85,.9],[p[0],h*.5,p[1]],c).rotation.y=a;}}
      // Giant vertical ad screens facing the neighbourhood; a few nearer ones change.
      if(rand()<(ring?.25:.5)){const sw=Math.min(w*.75,30),sh=sw*1.5,y=Math.max(sh/2+20,h*(.4+rand()*.3)),p=[x-dir[0]*(d/2+.6),y,z-dir[1]*(d/2+.6)],live=!ring&&screens.length<5;
       const sc=add(B.MeshBuilder.CreatePlane('skyline-screen',{width:sw,height:sh},scene),adMat(nextAd()),p,!live);sc.rotation.y=a;if(live)screens.push({mesh:sc,next:4+screens.length*2.3});}}});
    // The night sky (the owner, 2026-10-28: no visible dome edge). A closed sphere whose colour depends only on
    // elevation, so it has no rim, cap or seam: the fog colour at the horizon (distant towers fade straight into it),
    // a band of light pollution just above, polluted haze, then near-black overhead matching the clear colour.
    // A slower, flatter smog shell of drifting, wrap-around blotches lit from below by the neon sits inside it.
    const skyShells=[];{const fog=scene.fogColor,stops=[[-90,fog],[0,fog],[3,[.17,.3,.32]],[9,[.14,.25,.27]],[20,[.11,.2,.22]],[40,[.085,.155,.175]],[65,[.07,.125,.145]],[90,[.06,.11,.13]]],
     colour=e=>{for(let k=1;k<stops.length;k++)if(e<=stops[k][0]){const [e0,c0]=stops[k-1],[e1,c1]=stops[k],t=(e-e0)/(e1-e0),a=c0.r!=null?[c0.r,c0.g,c0.b]:c0,b2=c1.r!=null?[c1.r,c1.g,c1.b]:c1;return a.map((v,j)=>v+(b2[j]-v)*t);}return stops[stops.length-1][1];};
     const shell=(name,diameter,flat,paint)=>{const m=B.MeshBuilder.CreateSphere(name,{diameter,segments:low?16:28,sideOrientation:B.Mesh.BACKSIDE},scene),pos=m.getVerticesData(B.VertexBuffer.PositionKind),cols=[];
      for(let k=0;k<pos.length;k+=3){const e=Math.asin(Math.max(-1,Math.min(1,pos[k+1]/(diameter/2))))*180/Math.PI;cols.push(...paint(e));}
      m.setVerticesData(B.VertexBuffer.ColorKind,cols);m.scaling.y=flat;m.position.set(skyCentre[0],-40,skyCentre[1]);m.parent=target;m.isPickable=false;m.applyFog=false;m.infiniteDistance=false;skyShells.push(m);return m;};
     const dome=shell('night-sky',2900,1,e=>[...colour(e),1]),dm=new B.StandardMaterial('ncz-night-sky',scene);owned.push(dm);
     dm.disableLighting=true;dm.emissiveColor=B.Color3.White();dm.diffuseColor=B.Color3.Black();dm.specularColor=B.Color3.Black();dm.fogEnabled=false;dome.material=dm;dome.useVertexColors=true;
     scene.clearColor=new B.Color4(.06,.11,.13,1);
     if(!low){// Smog: tiling blotches (each drawn again across every edge so no seam shows), mapped flat from above
      // like a cloud deck, so nothing pinches overhead.
      const t=texture('smog',512,512,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);for(let n=0;n<110;n++){const x=rand()*W,y=rand()*H,r=20+rand()*70,a=.22+rand()*.35;
        for(const dx of [-W,0,W])for(const dy of [-H,0,H]){const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);gr.addColorStop(0,'rgba(255,255,255,'+a+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x+dx,y+dy,r*1.6,r*.8,0,0,Math.PI*2);g.fill();}}});
      t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;
      // A cloud deck lit from below: warmer (neon) toward the horizon, thinning a little straight overhead.
      const smog=shell('smog-shell',2500,.55,e=>{const a=e<-2?0:e<8?(e+2)/10:e<70?1:1-(e-70)/40,warm=Math.max(0,1-e/35);return [.2+.2*warm,.27+.03*warm,.33+.12*warm,a*.75];});
      {const pos=smog.getVerticesData(B.VertexBuffer.PositionKind),uv=[];for(let k=0;k<pos.length;k+=3)uv.push(pos[k]/1250*2.2,pos[k+2]/1250*2.2);smog.setVerticesData(B.VertexBuffer.UVKind,uv);}
      const sm=new B.StandardMaterial('ncz-smog',scene);owned.push(sm);sm.disableLighting=true;sm.diffuseColor=B.Color3.Black();sm.specularColor=B.Color3.Black();sm.emissiveColor=B.Color3.White();sm.opacityTexture=t;t.getAlphaFromRGB=true;sm.useAlphaFromDiffuseTexture=false;
      sm.fogEnabled=false;sm.backFaceCulling=false;smog.material=sm;smog.useVertexColors=true;smog.hasVertexAlpha=true;smog.alphaIndex=-10;}
     // Kept out of the glow layer (it would bloom the whole sky).
     const glow=scene.effectLayers?.find(l=>l.name==='void-glow');if(glow)for(const m of skyShells)glow.addExcludedMesh(m);}
    // IronEye drones patrol above the main street and the avenue.
    const drones=[];const droneBody=mat('ironeye','#1d1f24',{rough:.4,metal:.8});for(let i=0;i<(low?2:4);i++){if(QK&&!QT.inQuarter(QK,i<3?61:100,i<3?-100+i*30:-12.5))continue;free=true;const n=new B.TransformNode('ironeye-'+i,scene);n.parent=parent;const body=add(B.MeshBuilder.CreateSphere('ironeye-body',{diameter:.9,segments:10},scene),droneBody,[0,0,0],false);body.parent=n;body.scaling.y=.6;const eye=add(B.MeshBuilder.CreateDisc('ironeye-eye',{radius:.16,tessellation:12},scene),red,[0,0,-.46],false);eye.parent=n;for(const s of [-1,1]){const rot=box('ironeye-rotor',[.9,.04,.12],[s*.55,.25,0],frame,false);rot.parent=n;}drones.push({n,phase:i*1.7,x:i<3?61:100,z:i<3?-100+i*30:-12.5});free=false;}
    // Street pedestrians on the sidewalks.
    for(const [x,z,i] of [[52.6,-40,1],[69.4,-78,2],[52.6,-100,3],[34,-6.6,4],[98,-18.4,5]])if(!QK||QT.inQuarter(QK,x,z))characterModel('crew-ncz'+i,parent,[x,0,z],true);
    // Nightlife: people walking and standing about on the sidewalks, a few of them drunk (ncz-nightlife.js).
    const nightlife=root.VoidNightlife&&modelInstance?root.VoidNightlife.start({B,scene,parent,quality,instance:modelInstance,quarter:QK}):null;
    // The people who stay in the alley by the District (ncz-alley.js): talking, smoking, sitting, watching the door.
    const alleyLife=root.VoidAlley&&modelInstance&&(!QK||QK==='oldtown')?root.VoidAlley.start({scene,parent,quality,instance:modelInstance}):(QK==='outskirts'&&root.VoidOutskirtsLife&&modelInstance?root.VoidOutskirtsLife.start({scene,parent,quality,instance:modelInstance}):null);   // The Outskirts' own residents take the alley people's slot (this quarter only)
    // The street pair (ncz-street-pair.js): Reverie and Lace take turns on the Avenue's north pavement (or wherever the editor places them), twelve hours each (UTC), and a street cat looks for whichever is out.
    const streetPair=root.VoidStreetPair?mountStreetPair({B,scene,parent,quality,where:{scene:'street',quarter:QK}}):null;   // every quarter (19 Nov 2026: she may be placed anywhere walkable; it loads her only where she is)
    // Two street lights (the District's own lights are added with its rooms).
    const streetLights=[];if(!low)for(const [p,c,i,r] of [[[61,7,-40],'#ff5bd0',.9,34],[[61,7,-12],'#38e8ff',.8,30],[[61,7,-150],'#ff5bd0',.9,34],[[61,7,-196],'#38e8ff',.8,30]]){if(QK&&!QT.inQuarter(QK,p[0],p[2]))continue;const l=new B.PointLight('ncz-street-light',v(...p),scene);l.diffuse=B.Color3.FromHexString(c);l.intensity=i;l.range=r;l.parent=parent;streetLights.push(l);owned.push(l);}

    // ---- Alley: old dark brick, counterculture graffiti, pipes and vents ----
    // Old, dirty red brick (ambientCG Bricks097, CC0), darkened toward charcoal by its material.
    const brickTex=acg('brick-color'),brickNormal=acg('brick-normal');
    for(const tex of [brickTex,brickNormal])tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE; // repeat along and up the walls
    const brick=new B.PBRMaterial('ncz-alley-brick',scene);
    brick.albedoTexture=brickTex;brick.bumpTexture=brickNormal;
    brick.albedoColor=new B.Color3(.43,.41,.4);brick.metallic=0;brick.roughness=.86;
    brick.environmentIntensity=.6;brick.directIntensity=.69;brick.maxSimultaneousLights=4;
    owned.push(brick);
    if(spill&&QK==='oldtown')spill.receivers.push(brick);
    const painted=(!QK||QK==='oldtown')&&B.MaterialPluginBase&&!scene.getEngine().isWebGPU;
    if(painted){
     const path='assets/textures/ncz/paint.webp';
     const ink=new B.Texture(base?new URL(path,base).href:path,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE);
     ink.wrapU=ink.wrapV=B.Texture.CLAMP_ADDRESSMODE;ink.anisotropicFilteringLevel=4;
     // A failed or delayed atlas leaves bare masonry with the same normal map.
     const clear=B.RawTexture.CreateRGBATexture(new Uint8Array(4),1,1,scene,false,false);
     textures.push(ink,clear);
     paintBrick(B,brick,ink,clear);
    }
    // A brick wall box whose texture repeats every 2 m along and 1.6 m up (one copy of the photo).
    function brickWall(name,x0,z0,x1,z1,h,y0=0,t=.4){const len=Math.hypot(x1-x0,z1-z0),u=len/2,vv=h/1.6,ut=t/2,uv=[new B.Vector4(0,0,u,vv),new B.Vector4(0,0,u,vv),new B.Vector4(0,0,ut,vv),new B.Vector4(0,0,ut,vv),new B.Vector4(0,0,u,ut),new B.Vector4(0,0,u,ut)];
     const m=B.MeshBuilder.CreateBox(name,{width:x0===x1?t:len,height:h,depth:x0===x1?len:t,faceUV:x0===x1?[uv[2],uv[3],uv[0],uv[1],uv[4],uv[5]]:uv,wrap:true},scene);return add(m,brick,[(x0+x1)/2,y0+h/2,(z0+z1)/2]);}
    const A=S.alley,alleySteam=[];
    {
     // Low has no final sharpen attenuation. Keep the asphalt from washing out.
     const road=mat('alley-asphalt',painted?(low?'#a6a6af':'#f6f6ff'):'#b4b4bc',
       painted?{rough:.36,metal:.08}:{rough:.22,metal:.35});
     road.albedoTexture=acg('road-cracked-color');
     road.bumpTexture=acg('road-cracked-normal');
     if(painted)lightLaneProp(B,road);
     ground('alley-floor',A,road,.012,4);
    }
    // North side: a row of old brick buildings; south side: brick up to the District's front.
    // (20 Nov 2026: Old Town's back alley runs behind these buildings from z -50, and joins the District alley between x 109.2 and 114 (ncz-backalleys.js): they are 5.2 m deep
    // there and stop either side of the join; the random numbers run as before.)
    const joinN=BA?BA.MOUTHS&&BA.get('oldtown-north-alley')?.rects[1]:null,deep=BA?5.2:8,gapsN=joinN?[[joinN[0],joinN[1]]]:[],runs=(a,b,G)=>{let r=[[a,b]];for(const [g0,g1] of G)r=r.flatMap(([u,v])=>g1<=u||g0>=v?[[u,v]]:[[u,Math.min(v,g0)],[Math.max(u,g1),v]]).filter(([u,v])=>v-u>.05);return r;};
    for(let x=A[0];x<A[1];){const w=10+rand()*12,x1=Math.min(A[1],x+w),h=11+rand()*9;for(const [a,b] of runs(x,x1,gapsN)){brickWall('alley-building',a,A[3]+.2,b,A[3]+.2,h);box('alley-roof',[b-a,.4,deep],[(a+b)/2,h,A[3]+.2+deep/2],concrete);}if(!gapsN.some(([g0,g1])=>x>g0-.01&&x<g1+.01))brickWall('alley-building-side',x,A[3]+.2,x,A[3]+.2+deep,h);
     for(const [g0,g1] of gapsN)if(g0>x&&g0<x1){brickWall('alley-building-side',g0,A[3]+.2,g0,A[3]+.2+deep,h);brickWall('alley-building-side',g1,A[3]+.2,g1,A[3]+.2+deep,h);}x=x1;}
    const doorX=[DOOR.x-3,DOOR.x+3];
    {const lane=BA?BA.get('oldtown-terrace-lane')?.rects[0]:null;if(lane){brickWall('alley-south',A[0],A[2]-.2,lane[0],A[2]-.2,13);brickWall('alley-south',lane[1],A[2]-.2,footprints.district[0],A[2]-.2,13);}else brickWall('alley-south',A[0],A[2]-.2,footprints.district[0],A[2]-.2,13);}   // the lane to the back alleys opens off its south side (ncz-backalleys.js)
    brickWall('district-facade',footprints.district[0],A[2]-.2,doorX[0],A[2]-.2,13);brickWall('district-facade',doorX[1],A[2]-.2,footprints.district[1],A[2]-.2,13);brickWall('district-facade-over-door',doorX[0],A[2]-.2,doorX[1],A[2]-.2,9.4,3.6);
    brickWall('alley-end',A[1]+.2,A[2],A[1]+.2,A[3],14);
    box('district-roofline',[footprints.district[1]-footprints.district[0],.5,58.8],[(footprints.district[0]+footprints.district[1])/2,13,-91],concrete);
    // Pipes, vents, junction boxes, cables, a camera over the door, bins, crates, dim lamps.
    for(let x=A[0]+5;x<A[1]-3;x+=7+rand()*5){cyl('alley-pipe',.11,12,[x,6,A[3]-.15],pipe,true,8);if(rand()<.5)box('alley-ac',[1.1,.9,.6],[x+1.6,3+rand()*5,A[3]-.35],pipe);if(rand()<.4)box('junction-box',[.6,.8,.25],[x-1.4,1.8,A[3]-.18],mat('junction','#3d4741',{rough:.6,metal:.6}));}
    for(let x=A[0]+8;x<footprints.district[0]-2;x+=9+rand()*6){cyl('alley-pipe',.13,12,[x,6,A[2]+.1],rust,true,8);if(rand()<.5)box('alley-vent',[.9,.5,.4],[x+1.2,2.6,A[2]+.2],pipe);}
    for(const z of [A[3]-.3,A[2]+.25])for(let i=0;i<3;i++){const c=cyl('alley-cable',.025,A[1]-A[0],[(A[0]+A[1])/2,5+i*.45,z],frame,true,6);c.rotation.z=Math.PI/2;}
    box('dumpster',[2.6,1.3,1.6],[86,.65,-57],mat('dumpster','#2d4a3a',{rough:.7,metal:.4}));box('dumpster-lid',[2.7,.1,1.7],[86,1.35,-57],frame);
    box('alley-crates',[1,1,1],[97,.5,-60.7],rust);box('alley-crates',[.8,.8,.8],[97.1,1.4,-60.7],rust);box('alley-crates',[1,1,1],[133,.5,-56.4],rust);
    if(!painted){
    const poolTex=texture('alley-lamp-pool',256,256,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,4,W/2,H/2,W/2);r.addColorStop(0,'rgba(255,170,90,1)');r.addColorStop(.5,'rgba(255,140,70,.35)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,W,H);}),pool=new B.StandardMaterial('ncz-lamp-pool',scene);pool.diffuseColor=B.Color3.Black();pool.specularColor=B.Color3.Black();pool.emissiveTexture=poolTex;pool.disableLighting=true;pool.alphaMode=B.Engine.ALPHA_ADD;pool.alpha=.55;owned.push(pool);
    for(const x of [80,100,118,133]){add(B.MeshBuilder.CreateGround('alley-lamp-pool',{width:6,height:6},scene),pool,[x,.03,A[3]-2.6],false);add(B.MeshBuilder.CreatePlane('alley-lamp-wash',{width:6,height:5},scene),pool,[x,3.4,A[3]-.06],false);}
    }
    for(const x of [80,100,118,133]){box('alley-lamp',[.5,.12,.3],[x,5.2,A[3]-.4],amber);box('alley-lamp-arm',[.06,.06,.5],[x,5.3,A[3]-.2],frame);}
    if(painted){
     for(const x of [83.5,119]){
      box('alley-work-arm',[.16,.12,.72],[x,3.83,-61.3],frame);
      box('alley-work-hood',[.82,.14,.38],[x,3.76,-60.94],frame);
      box('alley-work-lens',[.74,.05,.32],[x,3.665,-60.94],white);
     }
     lightLaneProp(B,mats.dumpster);
    }
    for(let x=A[0]+6;x<A[1];x+=11)box('drain-grate',[.9,.02,.5],[x,.03,(A[2]+A[3])/2],mat('drain','#0d0e10',{rough:.5,metal:.8}));
    box('camera-arm',[.06,.06,.6],[DOOR.x-3.3,3.9,A[2]+.1],frame);box('camera-body',[.25,.2,.45],[DOOR.x-3.3,3.8,A[2]+.42],frame);box('camera-led',[.05,.05,.02],[DOOR.x-3.3,3.8,A[2]+.66],red);
    neon('alley-sign',['小心','WATCH YOUR STEP'],['#ff5bd0','#7ff0ff'],1.4,2.2,[A[0]+3,4.2,A[3]-.25],0);
    // ---- A lived-in alley (docs/development/ALLEY_LIFE.md): things left against the walls, two bare tubes, steam off the drains.
    // Everything sits against a wall or is flat on the ground: nothing is in the walking lane, at the District door or in front of the vestibule, and none of it collides.
    {const bag=mat('alley-bag','#0c0d10',{rough:.35,metal:.1}),drum=mat('alley-drum','#3b4a57',{rough:.55,metal:.6}),pallet=mat('alley-pallet','#5a4630',{rough:.9,metal:0});
     for(const [x,z,sx] of [[84.2,-56.4,1],[84.6,-57.1,.8],[87.9,-56.2,.9],[108.6,-56.2,1.1],[116.4,-61.1,.9],[101.2,-61.1,1]]){const b=add(B.MeshBuilder.CreateSphere('alley-bag',{diameter:.7,segments:8},scene),bag,[x,.24*sx,z],true);b.scaling.set(sx,.7*sx,sx*.9);}
     for(const [x,z] of [[107.4,-56.1],[115.2,-56.05],[115.9,-56.2]])cyl('alley-drum',.58,.9,[x,.45,z],drum,true,12);
     for(let k=0;k<4;k++)box('alley-pallet',[1.2,.13,1],[119.2,.07+k*.14,-56.2],pallet);box('alley-seat',[1.7,.46,.7],[93.6,.23,-61.15],rust);box('alley-seat',[.8,.4,.6],[95.1,.2,-61.2],rust);
     box('alley-tube',[1.9,.06,.06],[BA?121.5:113,3.15,A[3]-.32],magenta);box('alley-tube',[1.5,.06,.06],[92.4,3.4,A[3]-.32],cyan);box('alley-tube-back',[2.1,.2,.05],[BA?121.5:113,3.15,A[3]-.27],frame);box('alley-tube-back',[1.7,.2,.05],[92.4,3.4,A[3]-.27],frame);
     if(!low&&B.ParticleSystem&&(!QK||QK==='oldtown')){const puff=texture('alley-steam',64,64,(g,W,H)=>{g.clearRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2);r.addColorStop(0,'rgba(210,220,230,.5)');r.addColorStop(1,'rgba(210,220,230,0)');g.fillStyle=r;g.fillRect(0,0,W,H);});
      for(const x of [99,121]){const ps=new B.ParticleSystem('alley-steam',quality==='high'||quality==='ultra'?70:40,scene);ps.particleTexture=puff;ps.emitter=v(x,.05,(A[2]+A[3])/2);ps.minEmitBox=new B.Vector3(-.4,0,-.2);ps.maxEmitBox=new B.Vector3(.4,0,.2);
       ps.direction1=new B.Vector3(-.15,1,-.1);ps.direction2=new B.Vector3(.2,1.4,.1);ps.minEmitPower=.35;ps.maxEmitPower=.7;ps.minLifeTime=2.2;ps.maxLifeTime=4;ps.minSize=.5;ps.maxSize=1.5;ps.emitRate=quality==='high'||quality==='ultra'?14:9;
       ps.color1=new B.Color4(.75,.8,.86,.16);ps.color2=new B.Color4(.9,.8,.85,.1);ps.colorDead=new B.Color4(.8,.8,.85,0);ps.blendMode=B.ParticleSystem.BLENDMODE_STANDARD;ps.gravity=new B.Vector3(.05,.05,0);ps.start();alleySteam.push(ps);}}}
    // ---- The alley after the owner's reference (Nov 2026): a pink and a cyan tube in battered fittings with their light on the brick and the wet ground,
    // a fire in an oil drum, a real dumpster, vents, cans. Against the walls only; nothing collides; own random numbers so the seeded street layout is untouched.
    {let q=2026;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff,N=A[3]-.05,Sx=A[2]+.05;
     const spill=(c,w,h,p,wall,strength=.5)=>{const key='alley-spill-'+c+strength;if(!mats[key]){const t=texture(key,128,128,(g,W,H)=>{g.clearRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2),n=parseInt(c.slice(1),16),rgb=[n>>16,n>>8&255,n&255].join(',');r.addColorStop(0,'rgba('+rgb+','+strength+')');r.addColorStop(.45,'rgba('+rgb+','+strength*.4+')');r.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=r;g.fillRect(0,0,W,H);});t.hasAlpha=true;const m=texMat(key,t,{glow:true,alpha:true});m.backFaceCulling=false;m.alphaMode=B.Engine.ALPHA_ADD;m.disableDepthWrite=true;mats[key]=m;}
      const g=add(B.MeshBuilder.CreateGround('alley-spill',{width:w,height:h},scene),mats[key],p,false);if(wall){g.rotation.x=-Math.PI/2;if(wall==='s')g.rotation.y=Math.PI;}return g;};
     // tube lights: a bent steel hood, the tube under it, its colour on the wall and on the ground
     const tube=(x,y,side,c,len)=>{const z=side==='n'?N-.22:Sx+.22;box('alley-fitting',[len+.3,.07,.34],[x,y+.1,z],frame).rotation.x=side==='n'?.35:-.35;box('alley-fitting-arm',[.05,.05,.3],[x-len*.35,y+.1,side==='n'?N-.08:Sx+.08],frame);box('alley-fitting-arm',[.05,.05,.3],[x+len*.35,y+.1,side==='n'?N-.08:Sx+.08],frame);
      const t=cyl('alley-neon-tube',.035,len,[x,y,z],glowMat('alley-tube-'+c,c,1.25),true,8);t.rotation.z=Math.PI/2;if(!low&&!painted){spill(c,len*2.6,4.4,[x,y-.4,side==='n'?N-.02:Sx+.02],side,.55);spill(c,len*2.4,5,[x,.035,side==='n'?N-2.4:Sx+2.4],null,.42);}};
     tube(91,3.5,'n','#ff3fb4',2.2);tube(113,3.3,'n','#ff3fb4',1.9);tube(101,3.6,'s','#35d8ff',1.8);tube(126,3.4,'n','#35d8ff',1.6);
     // Preserve the independent distress sequence on the dumpster and cans.
     for(let i=0;i<4*260*5;i++)rnd();
     // an oil drum with a fire in it, by the alley mouth: the warm light of the reference's left edge
     {const fx=76.6,fz=N-.75;cyl('alley-firedrum',.34,.92,[fx,.46,fz],mat('alley-firedrum','#4a3220',{rough:.8,metal:.5}),true,14);for(const y of [.2,.62])cyl('alley-firedrum-band',.35,.04,[fx,y,fz],frame,true,14);cyl('alley-fire-core',.27,.06,[fx,.9,fz],glowMat('alley-ember','#ff7a1a',1.3),true,12);
      if(!low){if(!painted)spill('#ff8a2a',4.6,4.6,[fx,.036,fz-1.2],null,.6);if(!painted)spill('#ff8a2a',5,4,[fx,1.9,N-.02],'n',.5);if(B.ParticleSystem&&(!QK||QK==='oldtown')){const flame=texture('alley-flame',64,64,(g,W,H)=>{g.clearRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2);r.addColorStop(0,'rgba(255,240,190,1)');r.addColorStop(.4,'rgba(255,150,40,.7)');r.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=r;g.fillRect(0,0,W,H);});
        const ps=new B.ParticleSystem('alley-fire',60,scene);ps.particleTexture=flame;ps.emitter=v(fx,.92,fz);ps.minEmitBox=new B.Vector3(-.16,0,-.16);ps.maxEmitBox=new B.Vector3(.16,0,.16);ps.minSize=.22;ps.maxSize=.5;ps.minLifeTime=.35;ps.maxLifeTime=.8;ps.emitRate=55;ps.direction1=new B.Vector3(-.12,1,-.12);ps.direction2=new B.Vector3(.12,1.5,.12);ps.minEmitPower=.5;ps.maxEmitPower=1.1;ps.color1=new B.Color4(1,.75,.3,.9);ps.color2=new B.Color4(1,.45,.1,.8);ps.colorDead=new B.Color4(.5,.08,0,0);ps.blendMode=B.ParticleSystem.BLENDMODE_ADD;ps.start();alleySteam.push(ps);}}}
     // the dumpster: sloped lids, side ribs, wheels, stickers; cans on the ground; louvred vents and a steel service door on the north wall
     {const dm=mats['dumpster']||mat('dumpster','#2d4a3a',{rough:.7,metal:.4});for(const dx of [-.66,.66]){const lid=box('dumpster-lid-half',[1.28,.05,1.7],[86+dx,1.44,-57],frame);lid.rotation.x=.16;}for(const dx of [-1.31,1.31])for(const dz of [-.5,0,.5])box('dumpster-rib',[.05,1.1,.1],[86+dx,.68,-57+dz],dm);for(const dx of [-1.05,1.05])for(const dz of [-.62,.62])cyl('dumpster-wheel',.09,.08,[86+dx,.09,-57+dz],frame,true,10).rotation.x=Math.PI/2;
      for(let k=0;k<6;k++)box('dumpster-sticker',[.16+rnd()*.14,.12+rnd()*.1,.006],[85.1+rnd()*1.8,.5+rnd()*.6,-57.81],[glowMat('sticker-a','#d8d2c0',.22),glowMat('sticker-b','#c8448c',.22),glowMat('sticker-c','#c8a03a',.22)][k%3]).rotation.z=(rnd()-.5)*.5;
      const can=mat('alley-can','#8a8f96',{rough:.3,metal:.9});for(const [x,z] of [[84.9,-58.2],[85.5,-58.5],[110.3,-56.6],[124.6,-56.5]]){const c=cyl('alley-can',.033,.12,[x,.034,z],can,true,8);c.rotation.z=Math.PI/2;c.rotation.y=rnd()*3;}
      const vent=mat('alley-vent-steel','#22262b',{rough:.55,metal:.7});for(const x of [95.5,118.6]){box('alley-louvre',[1.3,.9,.06],[x,2.9,N-.03],vent);for(let k=0;k<7;k++){const sl=box('alley-louvre-slat',[1.2,.02,.09],[x,2.55+k*.115,N-.08],frame);sl.rotation.x=.6;}}
      box('alley-service-door',[1.1,2.15,.06],[99.4,1.08,N-.03],vent);box('alley-service-door-frame',[1.26,.08,.1],[99.4,2.2,N-.05],frame);for(const dx of [-.6,.6])box('alley-service-door-frame',[.08,2.2,.1],[99.4+dx,1.1,N-.05],frame);box('alley-door-lamp',[.34,.1,.16],[99.4,2.5,N-.12],glowMat('alley-door-lamp','#ffb45a',1.1));if(!low){spill('#ffb45a',2.6,2.6,[99.4,1.6,N-.02],'n',.45);spill('#ffb45a',2.4,2.6,[99.4,.036,N-1.3],null,.34);}}}
    // Preserve the street's seed after retiring twelve canvas tags.
    // 2 ghost choices + 1500 spray samples per tag, then 4 stencil
    // lines at 10 draws and 16 freehand lines at 28 draws each.
    for(let i=0;i<12*1502+4*10+16*28;i++)rand();
    // The three former posters tore at twelve points apiece (two draws each).
    for(let i=0;i<3*12*2;i++)rand();
    return {requestShip,clubShutter,onFace,faceRot,signSpots,wallScreens,bbox,A,S,puddle,batches,screens,skyShells,nightlife,alleyLife,streetPair,alleySteam,drones,rooftop};})();
    // ---- The District interior (first step of the interior/NeoChinatown separation, docs/void-runner/environment-separation.md). ----
    // Everything from here to the returned values builds the inside of the District under district-root; the street, the facade and the taxi zones are built outside it. It runs in place, so nothing changes yet; a later step moves it behind its own loader.
    // ---- The entrance and security vestibule: built in every area ----
    const kitAlias={};let kitMat=null,kitPiece=()=>null,doorFace=null,doorKid=null,handleM=null;   // set by buildEntrance; the interior uses them too
    const passage=[],insideLeaves=[],outerLeaves=[],innerLeaves=[];
    const {doors}=(function buildEntrance(){
    target=districtRoot;
    // Understated entrance: reinforced sliding door, small mark, camera. The frame is two jambs and a header (it
    // used to be one solid slab across the doorway, which is why the opened door never looked open).
    for(const x of [-3.05,3.05])box('district-door-jamb',[.3,3.6,.5],[x,1.8,20.15],frame);box('district-door-header',[6.4,.5,.5],[0,3.35,20.15],frame);
    // Both District doors are pairs of panels that slide into the walls (doors.tick below). Locked until the story
    // opens them, then automatic: they open as you approach from either side and close behind you.
    const doorPanels=(id,z,m,lightZ)=>{const panels=[-1,1].map(s=>{const p=box(id+'-panel',[2.82,3.1,.24],[s*1.41,1.55,z],m,false);p.name=id+(s<0?'-left':'-right');return p;});
     const seam=box(id+'-seam',[.04,3.1,.26],[0,1.55,z],frame,false);const light=box(id+'-status',[5.6,.06,.06],[0,3.15,lightZ],red,false);return {panels,seam,light};};
    const outerDoor=doorPanels('district-door',20,mat('door-steel','#343a42',{rough:.45,metal:.55}),19.84);
    neon('district-mark',['DD'],['#9b7bff'],.7,.4,[2.6,2.9,19.7],0,undefined,true);
    // Security lighting for the entrance, so a new player arriving at night can see the door: a cold lamp over the lintel, a dim magenta wash from the alley side (not on the low tier, which keeps only the lamp), and a faint lit strip along the header. Kept low so the alley stays dark.
    box('door-lintel-strip',[5.2,.05,.08],[0,3.66,19.55],mat('door-lintel','#2a6c78',{glow:'#5fe3f5'}),false);
    // Street side only: these lamps light the alley face of the door. Inside the District they would only add to its light count (14 instead of 12 at high quality made materials exceed the GPU's uniform-buffer limit and the scene never became ready). `area` exists once the street and interior are built separately; before that the lamps are built as before.
    if(typeof area==='undefined'||area!=='interior')for(const [p,c,i,r] of [[[0,3.3,18.4],'#8fe9ff',2.2,9],[[-4.2,2.4,17.6],'#ff4fc8',.8,7]].slice(0,low?1:2)){const l=new B.PointLight('district-entrance-light',v(...p),scene);l.diffuse=B.Color3.FromHexString(c);l.intensity=i;l.range=r;l.parent=target;owned.push(l);}

    // ---- Vestibule --------------------------------------------------------
    add(B.MeshBuilder.CreateGround('vestibule-floor',{width:6,height:6},scene),floor,[0,.02,23]);
    for(const side of [-1,1])box('vestibule-wall',[.3,3.6,6],[side*3.1,1.8,23],metal);box('vestibule-ceiling',[6.4,.3,6],[0,3.6,23],frame);
    // The vestibule's detailed lining: Blender-made pieces laid over the plain shell above (which stays as the outer wall and as the fallback when a model is missing).
    // The same pieces are placed the same way in the street area and in the interior area, so the room looks identical on both sides of the checkpoint.
    const kitTex=(name,kind)=>{const rel='assets/textures/district-interior/'+name+'_'+kind+'.jpg',t=new B.Texture(base?new URL(rel,base).href:rel,scene,false,false);t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;textures.push(t);return t;};
    const WALL_METALS=/^kit_(gunmetal|steel|paint)$/;   // the wall modules' own metals: their wear is in the pieces' vertex colours (tools/assets/kit/build_kit.py, hall_wall_4m), so they need less self-light to read
    kitMat=(name,vestibule=false)=>{
     if(!vestibule&&kitAlias[name])return kitAlias[name];
     if(name==='kit_emissive')vestibule=false;
     const key=(vestibule?'entry:':'kit:')+name;
     if(mats[key])return mats[key];
     const m=new B.PBRMaterial('ncz-'+(vestibule?'entry-':'')+name,scene);
     if(name==='kit_emissive'){m.albedoColor=B.Color3.Black();m.roughness=1;m.metallic=0;m.emissiveTexture=kitTex(name,'color');m.emissiveColor=B.Color3.White();m.emissiveIntensity=1.6;}
     else{const c=kitTex(name,'color'),orm=kitTex(name,'orm');m.albedoTexture=c;m.bumpTexture=kitTex(name,'normal');m.invertNormalMapX=true;m.invertNormalMapY=false;m.metallicTexture=orm;m.metallic=1;m.roughness=1;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useMetallnessFromMetallicTextureBlue=true;m.useAmbientOcclusionFromMetallicTextureRed=true;
      if(!vestibule){m.emissiveTexture=c;m.emissiveColor=name==='kit_goods'?new B.Color3(.26,.26,.28):WALL_METALS.test(name)?new B.Color3(.1,.105,.125):new B.Color3(.2,.21,.25);}}   /* kept low: the District is dark, and the colour comes from the lights and the glowing parts (the owner, 2026-11-13: the hallway read too grey) */   // a faint self-light: the room has no lamps of its own (the scene's light limit), so its surfaces must read by themselves
     owned.push(m);mats[key]=m;return m;};
    // opt.merge: a fixed piece of the building; its meshes join the per-material merge at the end of the build, so a long run of pieces costs a handful of draw calls.
    // The hallway standard (the owner, Nov 2026): wherever the first lining's modules are asked for, the container versions go in instead; the old ones remain the fallback if a new model is missing.
    const KSWAP={'district:hall_wall_2m_a':'district:hall_wall_2m_ka','district:hall_wall_2m_b':'district:hall_wall_2m_kb','district:hall_wall_2m_c':'district:hall_wall_2m_kc','district:hall_wall_2m_d':'district:hall_wall_2m_kd','district:hall_wall_1m':'district:hall_wall_1m_k','district:hall_pilaster_05m':'district:hall_pilaster_05m_k'};
    kitPiece=(name,p,ry=0,hide=[],opt={})=>{if(typeof modelInstance!=='function')return null;if(KSWAP[name]){const k=kitPiece(KSWAP[name],p,ry,[],opt);if(k)return k;}const n=modelInstance(name.includes(':')?name:'entry:'+name,target);if(!n)return null;n.position.set(...p);n.rotation.y=ry;
     for(const c of n.getChildren(null,false)){if(hide.some(h=>c.name.includes(h))){c.setEnabled(false);continue;}if(c.getTotalVertices?.()>0&&c.material){const want=String(c.material.name||'').replace(/^.*(kit_[a-z]+).*$/,'$1');const entry=name.startsWith('district_')&&!name.includes(':');
      c.material=kitMat(want,entry);
      if(entry&&want!=='kit_emissive')passage.push(c);
      c.hasVertexAlpha=false;c.isPickable=false;c.receiveShadows=false;if(opt.merge){const m=c.material;if(!staticMeshes.has(m))staticMeshes.set(m,[]);staticMeshes.get(m).push(c);}}}
     owned.push(n);return n;};
    const lined=!!kitPiece('district_vestibule_floor_6m',[3,.025,26]);
    if(lined){kitPiece('district_vestibule_ceiling_6m',[3,2.72,26]);kitPiece('district_vestibule_wall_6m',[-2.71,0,20],Math.PI/2,['__neon_1']);kitPiece('district_vestibule_wall_6m',[2.71,0,26],-Math.PI/2,['__neon_0']);
     kitPiece('district_door_portal_6m',[3.1,0,20.44]);kitPiece('district_door_portal_6m',[-3.1,0,25.56],Math.PI);if(typeof area==='undefined'||area!=='street')kitPiece('district_door_portal_6m',[3.1,0,26.44]);
     kitPiece('district_scanner_arch_5m',[2.6,0,23.2]);}
    // Stay within the original footprint at the inner end of the arch.
    // This is the existing automatic checkpoint. There is no additional prompt.
    const reader=modelInstance?.('entry:reader',target);
    if(reader){
     reader.position.set(2.35,0,24.5);
     const metal=mat('reader-enamel','#ffffff',{rough:.54,metal:.37});
     for(const m of reader.getChildMeshes().filter(m=>m.getTotalVertices())){
      const part=m.sourceMesh?m.sourceMesh.clone(m.name,m.parent,true):m;
      if(part!==m)m.dispose();
      part.material=metal;part.hasVertexAlpha=false;part.useVertexColors=true;
      part.isPickable=false;part.receiveShadows=false;passage.push(part);
     }
     const panel=texture('reader-status',320,256,(g,W,H)=>{
      g.fillStyle='#08151e';g.fillRect(0,0,W,H);
      g.fillStyle='#73d1e1';g.font='bold 16px monospace';g.fillText('THE DARKNET DISTRICT',18,32);
      g.fillStyle='#427c89';g.fillRect(18,46,284,2);
      g.fillStyle='#d8f8fc';g.font='bold 31px monospace';g.fillText('SECURITY SCAN',18,95);
      g.strokeStyle='#74dbea';g.lineWidth=3;
      for(const x of [24,296])for(const y of [121,217]){
       g.beginPath();g.moveTo(x,y+(y<160?18:-18));g.lineTo(x,y);g.lineTo(x+(x<160?18:-18),y);g.stroke();
      }
      for(let i=0;i<31;i++){
       const h=10+30*Math.abs(Math.sin(i*.38))*Math.abs(Math.sin(i*.83));
       g.fillStyle=i%4?'#4e9caa':'#9edfd4';g.fillRect(54+7*i,169-h,3,2*h);
      }
      g.fillStyle='#c2f3ff';g.fillRect(26,169,268,2);
     });
     const glass=B.MeshBuilder.CreatePlane('entry-reader-glass',{width:.388,height:.323},scene);
     const angle=.52;
     add(glass,texMat('reader-face',panel,{glow:true}),[2.35-.052-.076*Math.cos(angle),1.172+.076*Math.sin(angle),24.5],false);
     glass.rotation.set(angle,Math.PI/2,0);
     panel.level=low?1.18:1.55;
     box('entry-reader-pilot',[.007,.009,.085],[2.163,.787,24.5],amber);
    }else if(!(lined&&kitPiece('district_scanner_kiosk_1m',[2.05,0,24.25],Math.PI))){box('scanner-post',[.35,1.3,.35],[2.6,.65,24.5],frame);box('scanner-face',[.3,.4,.05],[2.6,1.25,24.31],cyan);}
    for(const z of [21.5,24.5])box('status-display',[.05,.6,1],[-2.92,2.2,z],[cyan,magenta][z>23?1:0]);
    box('vestibule-light',[4,.05,.3],[0,3.42,23],white);
    const innerDoor=doorPanels('district-inner-door',26,mat('door-inner','#1d2026',{rough:.35,metal:.9}),25.84);
    if(lined){
      const metal=kitMat('kit_metal',true),panels=[...outerDoor.panels,...innerDoor.panels];
      const finish=()=>{for(const panel of panels)panel.material=metal;};
      if(area!=='street'||metal.getActiveTextures().every(t=>t.isReady()))finish();
      else{
        // Keep the steel door leaves visible while their detailed finish streams in.
        const observer=scene.onBeforeRenderObservable.add(()=>{
          if(metal.getActiveTextures().every(t=>t.isReady())){finish();scene.onBeforeRenderObservable.remove(observer);}
        });
        panels[0].onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(observer));
      }
    }
    // ---- The doors after the owner's references (Nov 2026): heavy dark leaves with a raised octagonal panel, thin pink and blue light lines, twin handles and the District's name on the right-hand leaf,
    // seen the same from either side; a pink bar in every lintel; a fingerprint pad and a warm lamp outside; brighter light in the middle of the vestibule. Everything on a leaf is its child, so it slides with it.
    // Both areas share the same sliding hardware, markings and ceiling fixtures.
    doorFace=(kind,paintOnly=false)=>{const key=(paintOnly?'meeting-paint-':'door-face-')+kind;if(mats[key])return mats[key];const flip=kind==='left',t=texture(key,512,560,(g,W,H)=>{let q=kind.length*77;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;if(flip){g.translate(W,0);g.scale(-1,1);}
       g.fillStyle=paintOnly?'#23272f':'#535962';g.fillRect(0,0,W,H);for(let n=0;n<40;n++){g.fillStyle='rgba('+(rnd()>.6?'150,60,110':rnd()>.5?'150,100,40':'70,76,90')+','+(.03+rnd()*.05)+')';g.beginPath();g.ellipse(rnd()*W,rnd()*H,20+rnd()*80,10+rnd()*40,rnd()*3,0,7);g.fill();}
       g.lineCap='round';for(let n=0;n<110;n++){const x=rnd()*W,y=rnd()*H,a=rnd()*6.3,l=5+rnd()*rnd()*90;g.strokeStyle='rgba(170,176,190,'+(.05+rnd()*.14)+')';g.lineWidth=.6+rnd();g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
       const oct=(x0,y0,x1,y1,c)=>{g.beginPath();g.moveTo(x0+c,y0);g.lineTo(x1-c,y0);g.lineTo(x1,y0+c);g.lineTo(x1,y1-c);g.lineTo(x1-c,y1);g.lineTo(x0+c,y1);g.lineTo(x0,y1-c);g.lineTo(x0,y0+c);g.closePath();};
       g.strokeStyle='#454b58';g.lineWidth=6;g.strokeRect(6,6,W-12,H-12);oct(58,48,W-40,H-44,58);g.fillStyle=paintOnly?'#2c313b':'#4a525c';g.fill();g.strokeStyle='#596070';g.lineWidth=5;g.stroke();g.strokeStyle='rgba(190,196,210,.22)';g.lineWidth=1.5;oct(62,52,W-44,H-48,56);g.stroke();
       oct(150,330,W-70,H-74,44);g.fillStyle=paintOnly?'#252931':'#394049';g.fill();g.strokeStyle='#525968';g.lineWidth=4;g.stroke();g.fillStyle='#1a1e25';g.fillRect(14,190,34,56);g.fillRect(14,360,34,56);   /* hinges at the outer edge */
       if(paintOnly)drawMarks(g,W,H);
      });
      if(paintOnly)return t;
      function drawMarks(g,W,H){
       const line=(x0,y0,x1,y1,c)=>{g.save();g.shadowColor=c;g.shadowBlur=14;g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.shadowBlur=0;g.strokeStyle='#ffffff';g.lineWidth=1.2;g.stroke();g.restore();};
       line(W-58,120,W-58,250,'#39b8ff');line(W-66,400,W-66,480,'#ff3fb4');line(70,H-60,104,H-28,'#ff3fb4');line(70,60,104,30,'#39b8ff');
       if(kind==='logo'){g.save();g.strokeStyle='#8f74ff';g.lineWidth=2.5;g.shadowColor='#8f74ff';g.shadowBlur=8;g.beginPath();let x=206;g.moveTo(x,150);for(const [w,h] of [[14,22],[12,44],[16,30],[10,58],[16,36],[14,48],[12,26],[18,34]]){g.lineTo(x,150-h);g.lineTo(x+w,150-h);x+=w;g.lineTo(x,150);}g.lineTo(x+10,150);g.stroke();g.restore();
        g.fillStyle='#b7a5e6';g.textAlign='left';g.textBaseline='top';g.font='bold 26px Arial,Helvetica,sans-serif';g.fillText('THE',206,160);g.font='bold 40px Arial,Helvetica,sans-serif';g.fillText('DARKNET',204,186);g.fillText('DISTRICT',204,226);
        g.fillStyle='rgba(214,120,170,.75)';for(let k=0;k<4;k++){g.beginPath();g.moveTo(280+k*30,300);g.lineTo(300+k*30,300);g.lineTo(330+k*30,272);g.lineTo(310+k*30,272);g.fill();}}
      }
      const strips=texture(key+'-lamps',512,560,(g,W,H)=>{
       g.fillStyle='#000';g.fillRect(0,0,W,H);if(flip){g.translate(W,0);g.scale(-1,1);}
       drawMarks(g,W,H);
      });
      const m=new B.PBRMaterial('ncz-'+key,scene);owned.push(m);
      m.albedoTexture=t;m.roughness=.56;m.metallic=.41;
      m.emissiveTexture=strips;m.emissiveColor=B.Color3.White();m.emissiveIntensity=.92;
      mats[key]=m;return m;};
    doorKid=(parentMesh,mesh,m,pos,ry=0)=>{mesh.material=m;mesh.parent=parentMesh;mesh.position.set(...pos);mesh.rotation.y=ry;mesh.isPickable=false;return mesh;};
    // A common steel pressing on both sides of each animated leaf. The original
    // leaves keep their positions, timings, seam, collision and access logic.
    handleM=mat('door-handle','#23262d',{rough:.35,metal:.9});const handleGlow=glowMat('door-handle-light','#ff3fb4',.9);
    for(const d of [outerDoor,innerDoor])d.panels.forEach((leaf,i)=>{
     const sgn=i?1:-1;
     for(const side of [-1,1]){
      const m=doorFace(sgn*side<0?'logo':'left'),ry=side<0?0:Math.PI;
      const group=d===outerDoor?(side>0?insideLeaves:outerLeaves):(side<0?insideLeaves:innerLeaves);
      const shell=modelInstance?.('entry:leaf',leaf);
      if(shell){
       shell.position.set(0,0,side*.121);shell.rotation.y=ry;
       for(const mesh of shell.getChildMeshes().filter(n=>n.getTotalVertices())){
        const skin=mesh.sourceMesh?mesh.sourceMesh.clone(mesh.name,mesh.parent,true):mesh;
        if(skin!==mesh)mesh.dispose();
        skin.material=m;skin.isPickable=false;skin.receiveShadows=false;group.push(skin);
       }
      }else group.push(doorKid(leaf,B.MeshBuilder.CreatePlane('door-face',{width:2.82,height:3.1},scene),m,[0,0,side*.124],ry));
      const reach=shell ? .244 : .16;
      group.push(doorKid(leaf,B.MeshBuilder.CreateBox('door-handle',{width:.09,height:.42,depth:.07},scene),handleM,[-sgn*1.18,-.1,side*reach]));
      doorKid(leaf,B.MeshBuilder.CreateBox('door-handle-light',{width:.016,height:.2,depth:.012},scene),handleGlow,[-sgn*1.18,-.08,side*(reach+.038)]);
     }
    });
    // The metal only receives light from its own side of each doorway.
    for(const [key,receivers,z,y,color,radius,power] of [
     ['front',insideLeaves.concat(passage),21.9,2.56,'#c4e6ff',4.5,25],
     ['rear',insideLeaves.concat(passage),24.1,2.56,'#d9e5ff',5.8,low?48:75],
     ['hall',innerLeaves,27.42,2.76,'#f8bbd7',4.6,23],
     ['alley',outerLeaves,18.88,3.58,'#ffcca8',5.6,30]
    ]){
     if((key==='hall'&&area==='street')||(key==='alley'&&area==='interior'))continue;
     const lamp=new B.PointLight('ncz-portal-'+key,v(0,y,z),scene);
     lamp.includedOnlyMeshes=receivers;lamp.parent=target;lamp.range=radius;lamp.intensity=power;
     lamp.diffuse=B.Color3.FromHexString(color);lamp.renderPriority=1;owned.push(lamp);
     for(const mesh of receivers)mesh._resyncLightSources?.();
    }
    {const pinkBar=glowMat('door-lintel-pink','#ff3fa6',1.15),steel=mat('door-frame-steel','#15171c',{rough:.45,metal:.85}),blue=glowMat('door-corner-blue','#39b8ff',1),warm=glowMat('door-warm-lamp','#ffc27a',1.15);
     const vGlow=(c,w,d,p,wall,strength=.5)=>{const key='vest-glow-'+c+strength;if(!mats[key]){const t=texture(key,128,128,(g,W,H)=>{g.clearRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2),n=parseInt(c.slice(1),16),rgb=[n>>16,n>>8&255,n&255].join(',');r.addColorStop(0,'rgba('+rgb+','+strength+')');r.addColorStop(.45,'rgba('+rgb+','+strength*.4+')');r.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=r;g.fillRect(0,0,W,H);});t.hasAlpha=true;const m=texMat(key,t,{glow:true,alpha:true});m.backFaceCulling=false;m.alphaMode=B.Engine.ALPHA_ADD;m.disableDepthWrite=true;mats[key]=m;}
      const g=add(B.MeshBuilder.CreateGround('vest-glow',{width:w,height:d},scene),mats[key],p,false);if(wall){g.rotation.x=-Math.PI/2;g.rotation.y=wall;}return g;};
     // a lintel over a doorway, seen from the side `dir` (-1: from smaller z): housing, pink bar, chamfer plates in the top corners with a pink and a blue slash
     const lintel=(z,dir,y,half)=>{box('door-lintel-housing',[half*2+.3,.16,.1],[0,y,z],steel);box('door-lintel-bar',[half*1.5,.07,.05],[0,y,z+dir*.06],pinkBar);
      for(const sx of [-1,1]){const c=box('door-corner-plate',[.7,.16,.06],[sx*(half-.1),y-.3,z+dir*.02],steel);c.rotation.z=-sx*Math.PI/4;const l=box('door-corner-light',[.3,.03,.02],[sx*(half-.1),y-.3,z+dir*.06],sx<0?pinkBar:blue);l.rotation.z=-sx*Math.PI/4;const f=box('door-foot-light',[.26,.03,.02],[sx*(half-.02),.34,z+dir*.06],sx<0?blue:pinkBar);f.rotation.z=sx*Math.PI/4;}
      if(!low)vGlow('#ff3fa6',half*2.2,3,[0,.036,z+dir*1.4],0,.34);};
     lintel(19.86,-1,3.28,2.9);lintel(20.5,1,2.56,2.7);lintel(25.5,-1,2.56,2.7);if(typeof area==='undefined'||area!=='street')lintel(26.5,1,2.86,2.7);
     // outside: a warm caged lamp over the lintel, a fingerprint pad on the left jamb, the District's name in light on the wall
     box('door-warm-hood',[1.2,.08,.34],[0,3.98,19.7],steel).rotation.x=-.3;box('door-warm-lamp',[1.0,.12,.16],[0,3.9,19.72],warm);if(!low)vGlow('#ffc27a',4,3,[0,.037,18.6],0,.3);
     box('door-pad',[.3,.56,.06],[-3.05,1.42,19.87],steel);plane('door-pad-face',.24,.48,[-3.05,1.42,19.835],texMat('door-pad-face',texture('door-pad-face',128,256,(g,W,H)=>{g.fillStyle='#06090d';g.fillRect(0,0,W,H);g.strokeStyle='#39d8ff';g.lineWidth=3;g.strokeRect(16,14,W-32,96);for(let k=0;k<5;k++){g.beginPath();g.ellipse(W/2,66,8+k*7,10+k*8,0,Math.PI*.9,Math.PI*2.1);g.stroke();}g.fillStyle='#39d8ff';g.fillRect(24,20,W-48,5);for(let r=0;r<3;r++)for(let c=0;c<3;c++){g.fillStyle=(r*3+c)%4===0?'#ff3b30':'#3a1512';g.beginPath();g.arc(34+c*30,148+r*32,8,0,7);g.fill();}}),{glow:true}),0);
     neon('district-wall-name',['THE','DARKNET','DISTRICT'],['#ff5bd0','#ff5bd0','#ff5bd0'],2.3,1.7,[-5.5,2.7,19.7],0,undefined,true);
     // the middle of the vestibule: two cold white panels in the ceiling and their light on the floor and the side walls
     {const white=glowMat('vest-lamp-white','#cfe2ff',1.1);for(const z of [21.9,24.1]){box('vest-lamp-body',[1.7,.05,.6],[0,2.69,z],steel);box('vest-lamp-panel',[1.5,.03,.46],[0,2.66,z],white);if(!low){vGlow('#b8d4ff',4.4,3.4,[0,.036,z],0,.36);}}}}
    const doors=(()=>{const list=[{id:'district-door',flag:'districtDoor',z:20,...outerDoor,open:0,kick:0},{id:'district-inner-door',flag:'districtBadge',z:26,...innerDoor,open:0,kick:0}];let entryCycle=false,secured=!!root.VoidDistrict?.busy;   // built in the middle of a checkpoint transfer: the doors start sealed, so none stirs before the scan clears
     // Resolve against the *current* location. A scene can start ticking while the loader still
     // holds the previous area's collision array; caching that array leaves an invisible closed door.
     const green=mat('door-ok','#1d6b4a',{glow:'#3dffa8'}),solidOf=d=>(typeof walkingLocation!=='undefined'?walkingLocation?.solids:null)?.find?.(s=>s.id===d.id)||null;
     // In the street area the inner door stays shut and locked whatever the flags say: nothing is built behind it there.
     // In the interior area the OUTER door is shut the same way: the street is not built there. So the two doors can never be open together, and the only
     // way through is the checkpoint in the middle of the vestibule (district-transition.js), which seals both doors before anything is loaded.
     const isOpenable=d=>!(area==='street'&&d.id==='district-inner-door')&&!(area==='interior'&&d.id==='district-door');
     for(const d of list)if(isOpenable(d)&&(d.id==='district-door'||state.story?.flags?.[d.flag]))d.light.material=green;
     // Each frame: open toward 1 when unlocked and you're near (or just pressed E), else close; the collision box is
     // there whenever the door is less than 80% open, and a door never closes on you while you're in the doorway.
     function tick(dt){const cam=scene.activeCamera?.globalPosition,flags=(typeof state!=='undefined'?state:null)?.story?.flags||{};
      const [lx,lz]=cam?toWorld(cam.x,cam.z):[99,99];
      if(entryCycle&&lz>28)entryCycle=false;
      for(const d of list){const unlocked=isOpenable(d)&&(d.id==='district-door'||!!flags[d.flag]);if(unlocked&&d.light.material!==green)d.light.material=green;d.kick=Math.max(0,d.kick-dt);
       const near=Math.abs(lx)<3.4&&Math.abs(lz-d.z)<3,inDoorway=Math.abs(lx)<3.2&&Math.abs(lz-d.z)<1.1;
       const cyclingOuter=entryCycle&&d.id==='district-door',cyclingInner=entryCycle&&d.id==='district-inner-door';
       const want=secured?d.open>.05&&inDoorway:cyclingOuter?false:cyclingInner?unlocked&&list[0].open<=.02:unlocked&&(near||d.kick>0)||(d.open>.05&&inDoorway);
       const before=d.open;d.open=Math.max(0,Math.min(1,d.open+(want?1:-1)*dt*1.25));const e=d.open*d.open*(3-2*d.open);
       if(d.open!==before){d.panels[0].position.x=-1.41-e*2.75;d.panels[1].position.x=1.41+e*2.75;d.seam.setEnabled(e<.02);}
       const solid=solidOf(d);if(solid)solid.open=d.open>=.8;}}
     return {tick,list,
      // The checkpoint's controls. secure(true): both doors close and stay closed (a door still never closes on someone standing in it). closed(): the door
      // sensors: every panel fully shut AND its collision in place. release(id): end the seal and hold that one door open for a while.
      secure(on){secured=!!on;if(on)for(const d of list)d.kick=0;},get secured(){return secured;},
      closed(){return list.every(d=>{const solid=solidOf(d);return d.open<=.02&&(!solid||!solid.open);});},
      openness(){return list.reduce((sum,d)=>sum+d.open,0);},
      release(id,seconds=8){secured=false;entryCycle=false;const d=list.find(x=>x.id===id);if(d&&isOpenable(d))d.kick=seconds;},
      kick(id,seconds=4){const d=list.find(x=>x.id===id);if(d){d.kick=seconds;}},cycleIn(){entryCycle=true;return new Promise(resolve=>{const end=performance.now()+4000;function check(){if(list[0].open<=.02&&list[1].open>=.8||performance.now()>end)resolve();else requestAnimationFrame(check);}check();});},state:()=>list.map(d=>({id:d.id,open:+d.open.toFixed(2),locked:!(isOpenable(d)&&(d.id==='district-door'||typeof state!=='undefined'&&state?.story?.flags?.[d.flag])),blocking:!!solidOf(d)&&!solidOf(d).open}))};})();

    return {doors};})();
    if(area==='all'){if(seed!==SEAMS[0])console.warn('[NeoChinatown] random state before the interior changed; update SEAMS (interior detail will differ in the separate builds)');}else if(!wantStreet)seed=SEAMS[0];
    // ---- The District interior: hallway, rooms and terrace ----
    let podLamp=null;
    let finishLounge;
    const {lights,terminal,vrTick,podScreen,arcade,etiquette}=!wantInterior?{lights:[],terminal:{tick(){}},vrTick(){},podScreen:{tick(){}},arcade:{tick(){}},etiquette:{tick(){}}}:(function buildInterior(){
    // ---- Hallway and room shells -----------------------------------------
    // Dark wet-look tiles (the owner's reference pictures, 2026-10-17): low roughness so the neon reads in them.
    const tileTex=texture('district-tiles',512,512,(g,W,H)=>{g.fillStyle='#0d0e14';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=64)for(let x=0;x<W;x+=64){const s=15+rand()*9|0;g.fillStyle='rgb('+s+','+s+','+(s+7)+')';g.fillRect(x+2,y+2,60,60);}g.strokeStyle='#050608';g.lineWidth=3;for(let i=0;i<=W;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,H);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(W,i);g.stroke();}for(let i=0;i<10;i++){const x=rand()*W,y=rand()*H,r=30+rand()*60,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}});tileTex.uScale=6;tileTex.vScale=9;
    const tiles=mat('wet-tiles','#ffffff',{rough:.16,metal:.5});tiles.albedoTexture=tileTex;
    add(B.MeshBuilder.CreateGround('district-floor',{width:34,height:52},scene),tiles,[0,.02,52]);
    box('district-ceiling',[34,.3,52],[0,4.2,52],frame);
    // Keep this lining in its own batch. The two grilles can then illuminate
    // the wall behind the cabinets without reaching the adjoining bedrooms.
    const arcadeReceivers=[],arcadeWalls=[];
    const lining=mat('arcade-wall','#dbd8e4',{rough:.79,metal:.12});
    lining.albedoTexture=panelTex;
    // Walls only: furniture collision blocks (counters, the pod row) are drawn by their rooms, not as walls.
    for(const s of solids){if(!/^(hall|vr|vend|pods|arc|bar|shop|meet)-/.test(s.id)||/-(counter|row|table)$/.test(s.id)||/glass|partition/.test(s.id))continue;/* glass booths are drawn by the VR arcade */
     const arc=s.id.startsWith('arc-');
     const panel=box('district-wall',[Math.max(.3,s.size[0]),4.2,Math.max(.3,s.size[2])],[s.position[0],2.1,s.position[2]],arc?lining:metal,!arc);
     if(arc)arcadeWalls.push(panel);
    }
    // The hallway's lining and ceiling (interior rebuild, phase B): Blender-made modules along both walls and overhead. West side magenta, east side cyan.
    // Each wall run is: a column, as many 2 m modules as fit (four designs in turn), a 1 m module and a spare column for what is left, a column.
    // A cold white ceiling panel set up among the services and half hidden from below (the owner: less direct, the light coming from behind): a slatted grille under one end, a duct under the other, cables slung across.
    // `across`: the fixture lies along x (the pod room) instead of along the hallway.
    const serviceLamp=(x,z,f,y,across)=>{const white=mat('hall-lamp-white','#5f7088',{glow:'#b8d4ff',rough:.4}),cage=mat('hall-lamp-cage','#14171c',{rough:.5,metal:.8});white.emissiveIntensity=1.05;
     const B3=(n,sz,dx,dy,dz)=>box(n,across?[sz[2],sz[1],sz[0]]:sz,across?[x+dz,y+dy,z+dx]:[x+dx,y+dy,z+dz],cage);
     B3('hall-lamp-body',[1.7,.06,.7],0,0,0);box('hall-lamp-panel',across?[.56,.03,1.5]:[1.5,.03,.56],[x,y-.035,z],white);
     for(let k=0;k<6;k++)B3('hall-lamp-grille',[.78,.05,.022],f*.42,-.11,-.24+k*.096);for(const dz of [-.3,.3])B3('hall-lamp-grille',[.82,.03,.03],f*.42,-.08,dz);
     B3('hall-lamp-duct',[.5,.16,1.3],-f*.5,-.15,.1);B3('hall-lamp-duct',[.56,.03,.08],-f*.5,-.21,-.3);B3('hall-lamp-duct',[.56,.03,.08],-f*.5,-.21,.5);
     for(const [dz,r,dy] of [[-.12,.022,-.14],[.02,.03,-.16],[.19,.018,-.13]]){const c=cyl('hall-lamp-cable',r,2.6,across?[x+dz,y+dy,z+f*.15]:[x+f*.15,y+dy,z+dz],cage,true,6);if(across){c.rotation.x=Math.PI/2;c.rotation.y=dz*.5;}else{c.rotation.z=Math.PI/2;c.rotation.y=dz*.5;}}};
    // A soft pool of coloured light lying on the wet floor (a lamp's reflection): a glow that fades to nothing at its edge, never a hard-edged patch.
    const lightPool=(c,w,d,p,strength=.5)=>{const key='pool-'+c+strength;if(!mats[key]){const t=texture(key,128,128,(g,W,H)=>{g.clearRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,2,W/2,H/2,W/2),n=parseInt(c.slice(1),16),rgb=[n>>16,n>>8&255,n&255].join(',');r.addColorStop(0,'rgba('+rgb+','+strength+')');r.addColorStop(.45,'rgba('+rgb+','+strength*.42+')');r.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=r;g.fillRect(0,0,W,H);});t.hasAlpha=true;const m=texMat(key,t,{glow:true,alpha:true});m.backFaceCulling=false;m.alphaMode=B.Engine.ALPHA_ADD;m.disableDepthWrite=true;m.fogEnabled=false;mats[key]=m;}
     return add(B.MeshBuilder.CreateGround('light-pool',{width:w,height:d},scene),mats[key],p);};
    // Bounce light without ray tracing (the engine has none): the same soft glow stood up against a wall where a lamp would spill onto it, and a faint shaft of lit haze hanging under a ceiling light.
    const wallGlow=(c,w,h,p,ry,strength=.5)=>{const g=lightPool(c,w,h,p,strength);g.rotation.x=-Math.PI/2;g.rotation.y=ry;return g;};
    const lightShaft=(c,x,z,top,wide,across,strength=1)=>{const key='shaft-'+c+(strength===1?'':strength);if(!mats[key]){const t=texture(key,64,128,(g,W,H)=>{g.clearRect(0,0,W,H);const n=parseInt(c.slice(1),16),rgb=[n>>16,n>>8&255,n&255].join(',');for(let y=0;y<H;y++){const a=.13*strength*Math.pow(1-y/H,2.1);const r=g.createLinearGradient(0,0,W,0),spread=.18+.32*y/H;r.addColorStop(Math.max(0,.5-spread),'rgba('+rgb+',0)');r.addColorStop(.5,'rgba('+rgb+','+a+')');r.addColorStop(Math.min(1,.5+spread),'rgba('+rgb+',0)');g.fillStyle=r;g.fillRect(0,y,W,1);}});t.hasAlpha=true;const m=texMat(key,t,{glow:true,alpha:true});m.backFaceCulling=false;m.alphaMode=B.Engine.ALPHA_ADD;m.disableDepthWrite=true;m.fogEnabled=false;mats[key]=m;}
     for(const ry of across?[Math.PI/2,Math.PI/2+.5,Math.PI/2-.5]:[0,.5,-.5])plane('light-shaft',wide,top,[x,top/2,z],mats[key],ry);};

    // The rooms' own fittings (district-rooms.js): the vending machines, the oxygen bar, the store counter's cases, the VR play area. It builds with this file's kit, so its meshes merge and are released with the rest.
    const rooms=root.VoidDistrictRooms.build({B,scene,low,box,cyl,plane,add,mat,glowMat,texture,texMat,neon,glass,kitMat,lightPool,wallGlow,lightShaft,owned,textures,whenNear,get target(){return target;}});
    const NO_NEON=['__screen_0','__light_0','__screen_1','__light_1'];   // The owner, Nov 2026: no neon strips in the hallway; light it like his container-alley reference (cold white overhead, small red lamps at the doors)
    const hallLined=(()=>{if(!kitPiece('district:hall_ceiling_4m',[3,4.05-.62,30],0,NO_NEON,{merge:true}))return false;for(let z=34;z<=70;z+=4)kitPiece('district:hall_ceiling_4m',[3,4.05-.62,z],0,NO_NEON,{merge:true});
     for(let z=32,i=0;z<=68;z+=6,i++){serviceLamp(0,z,i%2?-1:1,3.41,false);if(!low){lightShaft('#a9c8ff',0,z,3.3,1.5,false,.3);lightPool('#a9c8ff',3.4,3.8,[0,.036,z],.12);}}   /* The owner, 15 Nov 2026: the white haze under each lamp stacked up and hid the view down the hallway; it is now a faint hint */
     const kinds=['a','b','c','a','d','b','a','c'];let n=0;
     const run=(side,a,b)=>{const hide=NO_NEON,ry=side<0?Math.PI/2:-Math.PI/2;let at=side<0?a:b;
      const put=(id,len,depth)=>{kitPiece('district:'+id,[side*(2.8-depth),0,at],ry,hide,{merge:true});at+=side<0?len:-len;};
      // The 4 m wall module (made with Blender; 3 m high, so a services band sits on it up to the ceiling) takes every stretch it fits; the older 2 m and 1 m modules fill what is left.
      const put4=()=>{if(!kitPiece('district:hall_wall_4m_a',[side*2.6,0,at],ry,[],{merge:true}))return false;kitPiece('district:hall_services_4m',[side*2.62,3,at],ry,[],{merge:true});at+=side<0?4:-4;return true;};
      let left=b-a-1;put('hall_pilaster_05m',.5,.28);while(left>=4&&put4())left-=4;while(left>=2){put('hall_wall_2m_'+kinds[n++%kinds.length],2,.2);left-=2;}if(left>=1){put('hall_wall_1m',1,.2);left-=1;}if(left>=.5)put('hall_pilaster_05m',.5,.28);put('hall_pilaster_05m',.5,.28);};
     for(const s of solids){const m=/^hall-(west|east)-/.exec(s.id);if(m)run(m[1]==='west'?-1:1,s.position[2]-s.size[2]/2,s.position[2]+s.size[2]/2);}
     // The hallway floor in the lining's own worn tile (half-metre tiles), laid over the room floor.
     const g=B.MeshBuilder.CreateGround('hall-floor',{width:5.6,height:44.5},scene),uv=g.getVerticesData('uv');for(let i=0;i<uv.length;i++)uv[i]*=i%2?22.25:2.8;g.setVerticesData('uv',uv);add(g,kitMat('kit_tile'),[0,.028,48.25]);return true;})();
    // kitAt puts a piece against a wall: `facing` is the way the piece looks, `face` the wall surface behind it, `s` where it starts along the wall (its low end).
    const kitAt=(id,facing,face,s,len,depth,y=0,hide=['__screen_0','__light_0'])=>kitPiece('district:'+id,facing==='+x'?[face+depth,y,s]:facing==='-x'?[face-depth,y,s+len]:facing==='+z'?[s+len,y,face+depth]:[s,y,face-depth],{'+x':Math.PI/2,'-x':-Math.PI/2,'+z':0,'-z':Math.PI}[facing],hide,{merge:true});
    // Doorways, clutter and people (interior rebuild, phase B second step). Each room's doorway gets a lintel with a light under it, a fascia for its sign and a tread plate.
    if(hallLined){const M=NO_NEON,C=NO_NEON;
     {const redLamp=mat('hall-lamp-red','#4a0c08',{glow:'#ff1438',rough:.4}),cage=mat('hall-lamp-cage','#14171c',{rough:.5,metal:.8});redLamp.emissiveIntensity=2.2;   // a red bulkhead lamp over every doorway, where the neon strip was
      for(const [x,z] of [[-2.5,34],[-2.5,49.5],[-2.5,62],[2.5,33],[2.5,47],[2.5,62.5]]){box('hall-door-lamp-body',[.1,.2,.5],[x,2.58,z],cage);box('hall-door-lamp',[.06,.12,.38],[x-Math.sign(x)*.05,2.58,z],redLamp);}
      box('hall-door-lamp-body',[.5,.2,.1],[0,2.58,70.28],cage);box('hall-door-lamp',[.38,.12,.06],[0,2.58,70.23],redLamp);}
     for(const [a,len] of [[31.5,5],[46.5,6],[59.5,5]])kitAt('hall_header_'+len+'m','+x',-2.8,a,len,.28,0,M);for(const [a,len] of [[30.5,5],[44.5,5],[60.5,4]])kitAt('hall_header_'+len+'m','-x',2.8,a,len,.28,0,C);
     kitAt('hall_header_6m','-z',70.58,-3,6,.28,0,M);
     kitAt('prop_crates_1m','+x',-2.6,37.6,1.2,.8)||box('hall-crates',[.8,1.3,1.2],[-2.2,.65,38.2],frame);kitAt('prop_crates_1m','-x',2.6,66.6,1.2,.8)||box('hall-crates',[.8,1.3,1.2],[2.2,.65,67.2],frame);
     kitAt('prop_bench_2m','-x',2.6,53,2,.5)||box('hall-bench',[.5,.9,2],[2.35,.45,54],frame);kitAt('prop_bench_2m','+x',-2.6,54.5,2,.5)||box('hall-bench',[.5,.9,2],[-2.35,.45,55.5],frame);
     // A few ordinary residents standing about, against the walls and out of the walking lane (ambient crowd figures: no names, no dialogue).
     for(const [id,x,z,fx,fz] of [['crew-hall-talk1',-2.0,40.3,-1.9,41.5],['crew-hall-talk2',-1.9,41.5,-2.0,40.3],['crew-hall-watch1',2.05,57.2,0,56],['crew-hall-talk3',2.0,38.4,0,39.5]]){const n=characterModel(id,target,[x,0,z],true);if(n?.rotation)n.rotation.y=Math.atan2(fx-x,fz-z);}}
    if(!hallLined)for(let z=28;z<78;z+=4){box('hall-beam',[6,.3,.3],[0,3.9,z],frame);box('hall-led',[.08,.05,3.6],[-2.6,3.85,z+2],z%8?cyan:magenta);box('hall-led',[.08,.05,3.6],[2.6,3.85,z+2],z%8?magenta:cyan);}
    // The hallway's posters: taken down for now (the owner, 16 Nov 2026; he will supply new ones). The four wall spots stay listed here: [z along the hallway, side (1 east, -1 west)].
    // To hang posters again, set HALL_POSTERS_SHOWN to true (or give each spot its own picture). Each spot still takes its turn in the advertisement order, so every other screen keeps the advertisement it had.
    const HALL_POSTER_SPOTS=[[30.5,1],[46,-1],[58,1],[66,-1]],HALL_POSTERS_SHOWN=false;
    for(const [z,side] of HALL_POSTER_SPOTS){const ad=nextAd();if(HALL_POSTERS_SHOWN)plane('hall-ad',1.2,1.8,[side*(hallLined?2.52:2.82),hallLined?2.0:2.2,z],adMat(ad),side>0?Math.PI/2:-Math.PI/2);}
    rooms.campaign(hallLined);   // the four campaign screens (two in the hallway, one in the arcade, one in the bar): the owner's anti-WarFlying lines (district-rooms.js CAMPAIGN)
    for(const z of [40,72])box('hall-camera',[.2,.2,.4],[2.7,3.6,z],frame);
    const signX=hallLined?2.5:2.8;   // room signs stand on the doorway fascias when the hallway is lined
    const roomSign=(lines,colors,p,ry)=>neon('room-sign-'+lines[0],lines,colors,2.4,.7,p,ry,'rgba(10,10,16,.9)',true);
    roomSign(['VR / ARCADE'],['#38e8ff'],[-signX,3.4,34],Math.PI/2);roomSign(['BAR · LOUNGE'],['#ffb347'],[signX,3.4,33],-Math.PI/2);
    roomSign(['ADMIN & IRIS'],['#9b7bff'],[signX,3.4,47],-Math.PI/2);roomSign(['VENDING'],['#6cff9e'],[-signX,3.4,49.5],Math.PI/2);
    roomSign(['SLEEP PODS'],['#ff5bd0'],[0,3.45,70.2],0);roomSign(['ARCADE'],['#ffe066'],[-signX,3.4,62],Math.PI/2);neon('room-sign-MEETING ROOM',['MEETING ROOM'],['#e8f0ff'],2.24,.29,[signX-.24,3.34,62.5],Math.PI/2,'#10151c',true);
    roomSign(['SMOKING AREA ↑'],['#ffb347'],[16.7,3.3,74.4],-Math.PI/2);
    neon('welcome',['THE DARKNET DISTRICT'],['#9b7bff'],5,.8,[0,3.3,26.6],Math.PI,undefined,true);

    // VR arcade (the owner, 2026-10-26): two standing VR booths behind glass, divided by a glass partition, with a
    // viewing strip by the hallway. One player is in a VR shooter, the other dances, dines and works menus.
    const boothGlass=glass('vr-glass','#bfe6ff',.07),boothFrame=mat('vr-frame','#1b1e24',{rough:.35,metal:.8});
    const booths=[{z0:29,z1:36,color:cyan,label:['NEON STRIKE','VR SHOOTER · SESSION LIVE'],tint:'#38e8ff'},{z0:36,z1:43,color:magenta,label:['SKYLINE SOCIAL','DANCE · DINE · PLAY'],tint:'#ff3fb4'}];
    for(const b of booths){const zc=(b.z0+b.z1)/2,len=b.z1-b.z0;
     // Floor, framing, lamps, racks and cameras: district-rooms.js (vr). Here: the tracking rig's beams, the glass and the session sign.
     // Tracking rig overhead: a frame with sensor pods at the corners.
     for(const z of [b.z0+.4,b.z1-.4])box('vr-rig-beam',[7.6,.12,.12],[-12.7,3.6,z],boothFrame);for(const x of [-16.4,-9])box('vr-rig-beam',[.12,.12,len-.8],[x,3.6,zc],boothFrame);
     // Glass front with slim posts and a lit sill; a small session sign above the glass, out of the way.
     box('vr-glass-front',[.06,2.9,len-.12],[-8.5,1.45,zc],boothGlass,false);
     neon('vr-session-'+b.z0,b.label,[b.tint,'#e8f0ff'],2.2,.55,[-8.42,3.25,zc],-Math.PI/2,'rgba(6,8,14,.92)');}
    // The partition between the booths.
    boothGlass.specularColor=B.Color3.Black();boothGlass.diffuseColor=new B.Color3(.1,.13,.16);boothGlass.emissiveColor=B.Color3.Black();   // The owner, 15 Nov 2026: a big white glare sat on the VR play area's glass (the pane's shine catching the hallway lamps); the pane is now clear
    box('vr-glass-partition',[7.9,2.9,.06],[-12.55,1.45,36],boothGlass,false);box('vr-partition-top',[7.9,.1,.12],[-12.55,2.95,36],boothFrame);
    // Viewing strip: a rail and a bench along the hallway side, a soft floor line.
    box('vr-rail',[.06,.06,13.6],[-7.6,1,36],pipe);for(const z of [30,34,38,42])box('vr-rail-post',[.06,1,.06],[-7.6,.5,z],pipe);
    // Interior rebuild, phase C: the room and both booths stay as they are; the walls get the hallway's lining (cyan in the north booth, magenta in the south)
    // and each booth an equipment rack with headsets on charge.
    if(kitAt('vr_rack_1m','+x',-16.8,34.7,1,.5)){kitAt('vr_rack_1m','+x',-16.8,36.3,1,.5);const C=['__screen_0','__light_0'],M=['__screen_1','__light_1'];
     for(const [z,k] of [[28.4,'a'],[30.4,'b'],[32.4,'c']])kitAt('hall_wall_2m_'+k,'+x',-16.8,z,2,.2,0,C);for(const [z,k] of [[37.6,'c'],[39.6,'b'],[41.6,'a']])kitAt('hall_wall_2m_'+k,'+x',-16.8,z,2,.2,0,M);
     for(const [x,k] of [[-16.6,'a'],[-14.6,'c'],[-12.6,'a'],[-10.6,'d'],[-7.4,'a'],[-5.4,'c']]){kitAt('hall_wall_2m_'+k,'+z',28.2,x,2,.2,0,C);kitAt('hall_wall_2m_'+k,'-z',43.8,x,2,.2,0,M);}}
    if(!instance('couch',[-4.6,0,41.5],-Math.PI/2))box('vr-bench',[1,.45,3],[-4.6,.22,41.5],mat('chair','#2a2340',{rough:.7}));
    characterModel('crew-vr-watch',target,[-5.4,0,33],true);

    // The wardrobe mirror: a wall panel on the south wall of the sleeping-pod room, east of the music screen (character-creator.js owns the screen it opens). Free and unlimited.
    // Three fittings share one atlas. Keep the original fallback geometry if the model is unavailable.
    const aisleParts=new Map();
    const fitting=(piece,p)=>{
     const n=modelInstance?.('district:aisle',target,piece);
     if(!n)return false;
     // districtRoot owns the instance. The GLB container owns its shared material.
     n.position.set(...p);
     const parts=n.getChildMeshes().filter(m=>m.getTotalVertices());
     for(const m of parts){m.isPickable=false;m.receiveShadows=false;}
     aisleParts.set(piece,parts);
     return true;
    };
    {const X=-9,Y=1.5,Z=70.82,W=512,H=768,t=texture('pod-wardrobe',W,H,g=>{
      g.fillStyle='#091219';g.fillRect(0,0,W,H);
      g.fillStyle='#162833';g.fillRect(26,172,460,384);
      g.strokeStyle='#24414c';g.lineWidth=1;g.beginPath();
      for(let i=0;i<13;i++){g.moveTo(40+36*i,180);g.lineTo(40+36*i,550);}
      for(let i=0;i<11;i++){g.moveTo(40,186+36*i);g.lineTo(472,186+36*i);}
      g.stroke();
      g.textAlign='center';g.fillStyle='#eef6eb';g.font='700 66px monospace';g.fillText('WARDROBE',256,87);
      g.font='bold 26px monospace';g.fillStyle='#79d8db';g.fillText('CHANGE YOUR LOOK',256,135);
      for(const s of [-1,1]){
       g.save();g.translate(256,366);g.scale(s,1);
       g.strokeStyle='#a9cccf';g.lineWidth=4;g.fillStyle='#29404b';
       const seam=(points,fill=false)=>{g.beginPath();for(const [x,y] of points)g.lineTo(x,y);if(fill)g.fill();g.stroke()};
       seam([[0,-140],[41,-146],[51,-115],[109,-90],[156,88],[116,105],[83,-3],[79,127],[0,135]],true);
       seam([[41,-146],[0,-54],[1,132]]);
       seam([[51,-115],[64,-72],[0,-54]]);
       seam([[87,-98],[69,-61],[83,-3]]);
       seam([[18,61],[62,35],[62,90],[18,99],[18,61]]);
       g.strokeStyle='#e3a055';g.lineWidth=8;seam([[94,-46],[118,-52]]);seam([[5,118],[76,111]]);
       g.strokeStyle='#80e7ed';g.lineWidth=3;
       for(let j=-6;j<=6;j++){g.beginPath();g.moveTo(193,j*24);g.lineTo(j%3?205:215,j*24);g.stroke();}
       g.restore();
      }
      g.fillStyle='#b5c6c9';g.font='bold 28px monospace';g.fillText('FREE · UNLIMITED',256,615);
      g.fillStyle='#b7eeec';g.fillRect(52,652,408,78);g.fillStyle='#101920';g.font='bold 38px monospace';g.fillText('[E] OPEN',256,704);
     });
     if(!fitting('wardrobe-case',[X,0,Z]))box('pod-wardrobe-frame',[1.62,2.32,.1],[X,Y,Z-.07],mat('wardrobe-shell','#121419',{rough:.32,metal:.85}),false);
     plane('pod-wardrobe-panel',1.4,2.1,[X,Y,Z],texMat('pod-wardrobe-panel',t,{glow:true}),Math.PI);}
    // Every capsule owns its emissive surfaces. The shared room no longer carries a music player.
    const podPlayers={};
    // st: null (idle) or {playing,title,position,volume,source}. 384x192, green-on-black like the reference.
    function drawPodPlayer(g,index,st){root.VoidPodPlayerUI?.draw(g,index,st);}   // the face, its buttons and their click regions are pod-player-ui.js
    // The pod's ambient-light panel face (after the owner's Tesana pod). It shows THIS pod's lighting choice; its three presets are clicked on the panel itself.
    const podLightFaces={},POD_LIGHTS=[['rest','REST','#ad5a94','#5a2a66'],['reading','READING','#fff0cb','#d9a860'],['music','MUSIC SYNC','#e96bbf','#7840a5']];
    function drawPodLights(g,index,preset,lv){
     const W=320,H=180,bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#1c1424');bg.addColorStop(1,'#0e0a14');g.fillStyle=bg;g.fillRect(0,0,W,H);
     g.textAlign='left';g.textBaseline='alphabetic';g.font='700 15px Arial,Helvetica,sans-serif';g.fillStyle='#f2d8ee';g.fillText('AMBIENT LIGHT',12,22);g.font='500 11px Arial,sans-serif';g.fillStyle='#9a86ae';g.fillText('POD '+String(index).padStart(2,'0'),136,22);
     const cur=POD_LIGHTS.find(p=>p[0]===preset)||POD_LIGHTS[0];
     POD_LIGHTS.forEach((p,i)=>{const x=12,y=34+i*46,on=p===cur;g.beginPath();g.roundRect?g.roundRect(x,y,150,38,8):g.rect(x,y,150,38);g.fillStyle=on?'rgba(178,74,212,.3)':'#1e1828';g.fill();g.strokeStyle=on?'#e96bbf':'#3e3050';g.lineWidth=on?2:1;g.stroke();
      g.font='700 13px Arial,sans-serif';g.fillStyle=on?'#ffe2f6':'#c8b8d8';g.fillText(p[1],x+10,y+17);for(let k=0;k<2;k++){g.beginPath();g.arc(x+15+k*12,y+28,4,0,Math.PI*2);g.fillStyle=p[2+k];g.fill();}
      if(p[0]==='music')for(let b=0;b<4;b++){const h=on&&lv?.on?4+[lv.bass,lv.mid,lv.high,lv.mid][b]*14:3;g.fillStyle=on?'#e96bbf':'#5a4a6a';g.fillRect(x+108+b*8,y+32-h,5,h);}});
     const ox=240,oy=86,glow=g.createRadialGradient(ox,oy,4,ox,oy,58);glow.addColorStop(0,cur[2]);glow.addColorStop(.55,cur[3]);glow.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=preset==='reading'?1:preset==='music'?.8:.55;g.fillStyle=glow;g.beginPath();g.arc(ox,oy,58,0,Math.PI*2);g.fill();g.globalAlpha=1;
     g.textAlign='center';g.font='700 12px Arial,sans-serif';g.fillStyle='#ffe8f8';g.fillText(cur[1],ox,160);g.font='500 10px Arial,sans-serif';g.fillStyle='#b8a4cc';g.fillText(preset==='reading'?'90%  ·  ON':preset==='music'?'FOLLOWS THE MUSIC':'40%  ·  ON',ox,173);g.textAlign='left';
    }
    /* Dispensary goods (the owner's reference, 15 Nov 2026): loose flower in a clear tub or a zip pouch, standing on a black dispenser foot with a round lit button and
       a dark label. (cx, floor): bottom centre; w, h: the room it has. */
    function budPack(g,cx,floor,w,h,kind,seed,accent,name){
     let q=seed|0;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff,fw=w*.92,fh=h*.2,bw=kind==='pouch'?w*.62:w*.74,bh=Math.min(h*.74,bw*1.15),bx=cx-bw/2,by=floor-fh*.55-bh;
     g.save();g.textAlign='center';g.textBaseline='middle';
     // the black dispenser foot, with its round lit button
     g.fillStyle='#0b0c10';g.beginPath();g.moveTo(cx-fw/2,floor);g.lineTo(cx-fw*.4,floor-fh);g.lineTo(cx+fw*.4,floor-fh);g.lineTo(cx+fw/2,floor);g.closePath();g.fill();g.strokeStyle='rgba(150,170,190,.35)';g.lineWidth=1;g.stroke();
     const br=Math.max(3,fh*.36);g.fillStyle='#e9f6ff';g.beginPath();g.arc(cx+fw*.27,floor-fh*.5,br,0,7);g.fill();g.strokeStyle=accent;g.lineWidth=Math.max(1.5,br*.4);g.stroke();g.fillStyle='rgba(30,40,60,.8)';g.fillRect(cx-fw*.34,floor-fh*.66,fw*.2,fh*.32);
     // the container: clear plastic, wider at the top, with the flower heaped inside
     const top=kind==='pouch'?bw*.5:bw*.5,bot=kind==='pouch'?bw*.46:bw*.4;g.beginPath();g.moveTo(cx-top,by);g.lineTo(cx+top,by);g.lineTo(cx+bot,by+bh);g.lineTo(cx-bot,by+bh);g.closePath();
     g.save();g.clip();g.fillStyle=kind==='pouch'?'rgba(40,70,48,.9)':'rgba(16,22,28,.82)';g.fillRect(bx-4,by,bw+8,bh);
     const fillTop=by+bh*(kind==='pouch'?.2:.38);for(let n=0;n<150;n++){const px=bx+rnd()*bw,py=fillTop+rnd()*(by+bh-fillTop),pr=bw*(.025+rnd()*.045),shade=rnd();g.fillStyle=shade>.965?'#b8782a':shade>.7?'#7d9a58':shade>.45?'#5b7f3c':shade>.2?'#44662e':'#2c4a22';g.beginPath();g.arc(px,py,pr,0,7);g.fill();if(shade>.7){g.fillStyle='rgba(230,240,210,.22)';g.beginPath();g.arc(px-pr*.3,py-pr*.3,pr*.4,0,7);g.fill();}}
     const sheen=g.createLinearGradient(bx,0,bx+bw,0);sheen.addColorStop(0,'rgba(255,255,255,.28)');sheen.addColorStop(.18,'rgba(255,255,255,.04)');sheen.addColorStop(.8,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(255,255,255,.2)');g.fillStyle=sheen;g.fillRect(bx-4,by,bw+8,bh);g.restore();
     g.strokeStyle='rgba(225,240,255,.8)';g.lineWidth=1.5;g.stroke();
     if(kind==='pouch'){g.fillStyle='rgba(235,245,255,.85)';g.fillRect(cx-top,by-2,top*2,4);g.fillStyle=accent;g.fillRect(cx-top,by+4,top*2,2);}   // the zip
     else{g.fillStyle='rgba(235,245,255,.8)';g.fillRect(cx-top-2,by-5,top*2+4,6);g.strokeStyle='rgba(255,255,255,.9)';g.strokeRect(cx-top-2,by-5,top*2+4,6);}   // the lid
     // the dark label
     const lw=bw*.56,lh=bh*.36,ly=by+bh*.56;g.fillStyle='#08080b';g.beginPath();g.ellipse(cx,ly,lw/2,lh/2,0,0,7);g.fill();g.fillStyle=accent;let size=Math.max(6,Math.round(lh*.34));const words=String(name||'').split(/[ \/]+/).filter(Boolean).slice(0,2);g.font='900 '+size+'px Arial,Helvetica,sans-serif';while(size>5&&Math.max(...words.map(t=>g.measureText(t).width))>lw*.84){size--;g.font='900 '+size+'px Arial,Helvetica,sans-serif';}
     words.forEach((t,n)=>g.fillText(t,cx,ly+(n-(words.length-1)/2)*(size+1)));g.restore();}
    // The vending unit's lit shelves: one picture shared by all ten pods (same stock everywhere).
    function drawPodVending(g,W,H){
     // A dark cabinet lit shelf by shelf (the owner's references, Nov 2026): a cold white tube under each shelf, one shelf washed pink, the goods standing in their own light.
     const rows=Math.ceil(POD_VENDING.length/5),cols=5,rh=H/rows,cw=W/cols;g.fillStyle='#070910';g.fillRect(0,0,W,H);
     for(let r=0;r<rows;r++){const wash=g.createLinearGradient(0,r*rh,0,(r+1)*rh),tint=r===2?'255,86,190':r===3?'150,120,255':'214,236,255';wash.addColorStop(0,'rgba('+tint+',.5)');wash.addColorStop(.35,'rgba('+tint+',.16)');wash.addColorStop(1,'rgba('+tint+',.05)');g.fillStyle=wash;g.fillRect(0,r*rh,W,rh);g.fillStyle='rgba('+tint+',.95)';g.fillRect(W*.04,r*rh+3,W*.92,4);}
     g.textAlign='center';g.textBaseline='middle';
     POD_VENDING.forEach((d,i)=>{const r=Math.floor(i/cols),c=i%cols,cx=c*cw+cw/2,floor=(r+1)*rh-22,k=d.kind,tall=/bottle|can|spray|vape/.test(k),wide=/bento|medkit|parcel|tin/.test(k),pack=k==='tub'||k==='pouch'||k==='jar',w=tall?cw*.34:wide?cw*.7:cw*.5,h=tall?rh*.66:wide?rh*.36:k==='stubby'||k==='jar'?rh*.44:rh*.56,x=cx-w/2,y=floor-h;
      if(pack){budPack(g,cx,floor,cw*.78,rh*.72,k==='pouch'?'pouch':'tub',i*7919+17,d.art[3],d.name);g.fillStyle='#0b0d14';g.fillRect(c*cw+5,(r+1)*rh-17,cw-10,14);g.fillStyle='#ffb84a';g.font='700 11px Consolas,Menlo,monospace';g.fillText(d.code+'  '+d.price.toFixed(2),cx,(r+1)*rh-9.5);return;}
      g.fillStyle='rgba(10,14,30,.35)';g.fillRect(x+3,floor-3,w,5);const fill=g.createLinearGradient(x,y,x+w,y+h);fill.addColorStop(0,d.art[0]);fill.addColorStop(1,d.art[1]);g.fillStyle=fill;
      if(k==='bottle'||k==='spray'){g.fillRect(x+w*.3,y-rh*.08,w*.4,rh*.1);g.fillStyle=d.art[3];g.fillRect(x+w*.28,y-rh*.11,w*.44,rh*.04);g.fillStyle=fill;}
      g.beginPath();g.roundRect?g.roundRect(x,y,w,h,tall?6:4):g.rect(x,y,w,h);g.fill();
      if(k==='jar'){   // a clear jar: glass, a heap of buds, a lid, a dark label
       g.fillStyle='rgba(8,12,18,.92)';g.fillRect(x+2,y+2,w-4,h-4);let q=i*7919+17;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;
       for(let n=0;n<46;n++){const bx=x+5+rnd()*(w-10),by=y+h*.2+rnd()*(h*.74),br=2.5+rnd()*4.5,shade=rnd();g.fillStyle=shade>.86?'#c8862e':shade>.5?'#5f8f3a':shade>.2?'#3f6d2c':'#27481f';g.beginPath();g.arc(bx,by,br,0,7);g.fill();}
       g.strokeStyle='rgba(220,240,255,.75)';g.lineWidth=2;g.strokeRect(x+1,y+1,w-2,h-2);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x+4,y+4,3,h-8);g.fillStyle=i%2?'#e85ab0':'#e8ecf2';g.fillRect(x-2,y-7,w+4,9);g.fillStyle='#0c0c10';g.beginPath();g.ellipse(cx,y+h*.55,w*.3,h*.2,0,0,7);g.fill();}
      g.fillStyle=d.art[3];g.fillRect(x,y+h*.72,w,3);g.fillStyle=d.art[2];g.save();g.translate(cx,y+h*.42);if(tall)g.rotate(-Math.PI/2);const span=(tall?h:w)-8,words=tall?[d.name]:d.name.split(/[ \/]+/).filter(Boolean).slice(0,2);let size=15;g.font='900 '+size+'px Arial,Helvetica,sans-serif';while(size>7&&Math.max(...words.map(t=>g.measureText(t).width))>span){size--;g.font='900 '+size+'px Arial,Helvetica,sans-serif';}
      words.forEach((t,n)=>g.fillText(t,0,(n-(words.length-1)/2)*(size+1)));g.restore();
      g.fillStyle='#0b0d14';g.fillRect(c*cw+5,(r+1)*rh-17,cw-10,14);g.fillStyle='#ffb84a';g.font='700 11px Consolas,Menlo,monospace';g.fillText(d.code+'  '+d.price.toFixed(2),cx,(r+1)*rh-9.5);});
     g.fillStyle='#3a4150';for(let r=1;r<=rows;r++)g.fillRect(0,r*rh-22,W,3);
    }
    const podScreen=(()=>{
     const rest=B.Color3.FromHexString('#ad5a94'),reading=B.Color3.FromHexString('#fff0cb'),musicColor=B.Color3.FromHexString('#e96bbf');
     let playerClock=0,playerSig='',lightSigs={};
     return {tick(dt=.016){const music=root.VoidPodMusic,lv=music?.levels?.();
      const nowMs=typeof performance!=='undefined'?performance.now():Date.now();   // real time: the game clock stands still while the player lies in the pod
      if(nowMs>=playerClock&&music?.state){playerClock=nowMs+120;const st=music.state(),index=music.activePod||music.selectedPod||0,sig=index+'|'+st.playing+'|'+st.title+'|'+Math.floor(st.position||0)+'|'+Math.round((st.volume||0)*20)+'|'+st.source+'|'+st.shuffle+'|'+st.repeat+'|'+st.index+'|'+st.count+'|'+st.keeping+'|'+st.status+'|'+(root.VoidPodPlayerUI?.sig()||'');
       if(sig!==playerSig){const prev=Number(playerSig.split('|')[0])||0;playerSig=sig;if(prev&&prev!==index&&podPlayers[prev]){drawPodPlayer(podPlayers[prev].getContext(),prev,null);podPlayers[prev].update();}
        if(podPlayers[index]){drawPodPlayer(podPlayers[index].getContext(),index,st);podPlayers[index].update();}}
        for(let index=1;index<=10;index++){const face=podLightFaces[index];if(!face)continue;const preset=music.lightingFor?.(index)||'rest',live=preset==='music'&&music.activePod===index&&lv?.on,sig=preset+(live?'|'+Math.round(lv.bass*6)+Math.round(lv.mid*6)+Math.round(lv.high*6):'');if(lightSigs[index]!==sig){lightSigs[index]=sig;drawPodLights(face.getContext(),index,preset,live?lv:null);face.update();}}}
      for(let index=1;index<=10;index++){const preset=music?.lightingFor?.(index)||'rest',reactive=preset==='music'&&music?.activePod===index&&lv?.on;
       const led=mats['tesana-pod-led-'+index],inner=mats['pod-inner-'+index];if(led)led.emissiveColor=(preset==='reading'?reading:preset==='music'?musicColor:rest).scale(reactive?1+1.2*Math.max(lv.bass,lv.mid):preset==='reading'?.9:.4);
       if(podLamp&&index===(music?.activePod||1)){
        podLamp.position.set(-5.2+((index-1)%5)*2.6,index>5?3.08:1.38,76.7);
        podLamp.diffuse=preset==='reading'?reading:preset==='music'?musicColor:rest;
        podLamp.intensity=preset==='reading'?3.6:reactive?1.7+.9*lv.bass:2.4;
       }
       if(inner)inner.emissiveColor=reading.scale(reactive?.68+.4*lv.bass:preset==='reading'?1.3:.58);}
     }};})();

    // The two players. Each keeps to the middle of its booth and runs its own routine of whole moves (a start, a
    // middle and an end), with uneven pauses, so they never look like synchronised machines.
    const vrPlayers=[];
    function vrPlayer(look,x,z,routine){
     const crew=look;look=root.VoidDistrictPeople?.lookFor?.(crew)||look;   /* Cade and Lumi wear their street figures (district-people.js `figure`, NPC upgrade 18 Nov 2026); the old vr-player look if that file is missing */
     const home=target;const place=()=>{const node=root.VoidAssets?.instance?.('crowd:'+look,home)||(look!==crew&&root.VoidAssets?.instance?.('crowd:'+crew,home));if(!node)return false;const used=node.name.startsWith('crowd:'+look+'-')?look:crew;if(used!==crew)root.VoidCrowd?.dress?.(node,used,crew);node.position.set(x,0,z);node.rotation.y=Math.PI/2;node.metadata={...node.metadata,character:crew}; // faces the glass and the viewers; named for the V1 camera's tags (the crew id: district-people.js)
      const c=root.VoidCrowd?.animate(node,used,'idle');if(c)vrPlayers.push({node,c,routine,home:z<36?0:1,step:0,timer:.5+rand()*2,base:Math.PI/2,turn:0,want:0});return true;};
     if(!place()){const off=root.VoidAssets?.onLoaded?.((id,ok)=>{if(disposed)return;if(id==='crowd:'+look&&!ok&&crew!==look)request?.('crowd:'+crew);if((id==='crowd:'+look||id==='crowd:'+crew)&&place())off?.();});
      owned.push({dispose:()=>off?.()});if(request)whenNear(x,z,()=>request('crowd:'+look));}}
    // Shooter: lift into aim, track, fire, take a hit, duck, come back up, aim low, fire, lower and breathe.
    const shooter=[['vr-aim',1.2,0],['vr-shoot',0,.15,'vr-aim'],['vr-aim',.8,-.35],['vr-shoot',0,-.35,'vr-aim'],['vr-aim-up',1.4,.25],['vr-shoot',0,.25,'vr-aim-up'],['vr-hit',0,0,'vr-aim'],['vr-duck',1.6,0],['vr-aim-down',1.3,-.2],['vr-shoot',0,-.2,'vr-aim-down'],['vr-aim',1,.4],['vr-shoot',0,.4,'vr-aim'],['idle',2.4,0]];
    // Second player: a dance, then a virtual meal, then working menus and talking to someone only they can see.
    const social=[['dance',9,0],['idle',1.6,0],['pickup',0,0,'idle'],['interact',0,0,'idle'],['idle',1.2,0],['pickup',0,.2,'idle'],['interact',0,.2,'idle'],['idle',1.8,0],['menu',2.6,-.2],['menu-tap',0,-.2,'menu'],['menu',1.4,.25],['menu-tap',0,.25,'menu'],['talk',3.4,0],['idle',2.2,0]];
    vrPlayer('vr-player-a',-12.6,32.4,shooter);vrPlayer('vr-player-b',-12.6,39.6,social);
    // The arcade terminal (vr-core.js): a booth's player takes off the session and gives the booth to the visitor.
    // The owner, 17 Nov 2026: they used to slide to the booth's far corner in 1.4 s ("pushed to the far corner"). Now they walk out of the play area the way people
    // come in: through the gap at the end of the glass (north of booth one, south of booth two), round the rail's end, across the viewing strip, out of the room's
    // door into the hallway and up it, out of sight; then they are hidden. Only this player's own view changes (the booth players are local scenery, not shared).
    // The scene is rebuilt after the simulation, so they are back at their rig when the visitor returns.
    const BOOTH_EXITS=[[[-9.7,28.62],[-8.5,28.62],[-7.3,28.95],[-6.4,30.2],[-4.4,31.9],[-3.4,32.4],[0,32.4],[0,26]],[[-9.7,43.38],[-8.5,43.38],[-7.3,43.05],[-6.3,42],[-6,38.4],[-4.4,37.2],[-3.4,35.6],[0,35.6],[0,26]]];
    const pathAt=(path,d)=>{for(let i=1;i<path.length;i++){const L=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);if(d<=L||i===path.length-1){const k=L?Math.min(1,d/L):1;return {x:path[i-1][0]+(path[i][0]-path[i-1][0])*k,z:path[i-1][1]+(path[i][1]-path[i-1][1])*k,yaw:Math.atan2(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])};}d-=L;}return {x:path[0][0],z:path[0][1],yaw:0};};
    root.VoidNeoChinatown&&(root.VoidNeoChinatown.booths={exits:BOOTH_EXITS,stepAside(i){const z=[32.4,39.6][i],p=vrPlayers.find(p=>Math.abs(p.node.position.z-z)<.5);if(!p||p.aside||!BOOTH_EXITS[i])return false;
     const path=[[p.node.position.x,p.node.position.z],...BOOTH_EXITS[i]];p.aside={d:0,path,len:path.reduce((s,q,k)=>k?s+Math.hypot(q[0]-path[k-1][0],q[1]-path[k-1][1]):0,0),time:0};p.want=p.turn=0;
     if(p.c.has('walk'))try{p.c.play('walk');}catch{}return true;},
     where(i){const p=vrPlayers.find(p=>p.home===i);return p&&!p.node.isDisposed()?{x:p.node.position.x,z:p.node.position.z,yaw:p.node.rotation.y,shown:p.node.isEnabled(),leaving:!!p.aside,gone:!!p.aside?.gone}:null;}});
    function vrTick(dt){for(const p of vrPlayers){if(p.node.isDisposed())continue;
      if(p.aside){const a=p.aside;if(a.gone)continue;a.time+=dt;a.d=Math.min(a.len,a.d+dt*1.25);const at=pathAt(a.path,a.d);p.node.position.x=at.x;p.node.position.z=at.z;   // a walking pace (district-life.js)
       const turn=Math.atan2(Math.sin(at.yaw-p.node.rotation.y),Math.cos(at.yaw-p.node.rotation.y));p.node.rotation.y+=turn*Math.min(1,dt*7);if(!p.c.has('walk'))p.c.walk(a.time);
       if(a.d>=a.len){a.gone=true;p.node.setEnabled(false);}continue;}
      if(p.home===0){
       const visit=root.VoidPixelNeon?.boothVisit;
       // The trainer waits on the viewing strip while Pixel has the booth.
       // Player-controlled VR keeps priority through the existing aside state.
       const path=p.visitorPath??= [[-12.6,32.4],...BOOTH_EXITS[0].slice(0,4),[-6.8,32.2]];
       const length=p.visitorLength??=path.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-path[i][0],q[1]-path[i][1]),0);
       const desired=visit?Math.min(length,.95*Math.min(visit.elapsed,visit.remaining)):0;
       const old=p.visitorDistance||0;
       if(desired>0||old>0){
        // Streamed-in booth players join the same visit clock as Pixel.
        // A scene opened halfway through the visit already has a clear booth.
        const d=visit?desired:Math.max(0,old-dt*1.25),q=pathAt(path,d);
        const moving=Math.abs(old-d)>1e-6,clip=moving?'walk':d>0?'watch':'idle';
        if(clip!==p.visitorClip){p.c.play(p.c.has(clip)?clip:'idle');p.visitorClip=clip;}
        p.node.position.x=q.x;p.node.position.z=q.z;
        const yaw=moving?q.yaw+(d<old?Math.PI:0):d>0?-Math.PI/2:p.base;
        p.node.rotation.y+=Math.atan2(Math.sin(yaw-p.node.rotation.y),Math.cos(yaw-p.node.rotation.y))*Math.min(1,dt*7);
        p.visitorDistance=d;
        if(d>0)continue;
        p.visitorClip=null;p.timer=0;
       }
      }
      p.timer-=dt;
      // Small turns of the whole body toward where the virtual action is; the arms and legs come from the clips.
      p.turn+=(p.want-p.turn)*Math.min(1,dt*2.5);p.node.rotation.y=p.base+p.turn;
      if(p.timer>0||p.c.busy)continue;const [clip,hold,turn,after]=p.routine[p.step++%p.routine.length];p.want=turn;
      if(after){const len=p.c.playOnce(clip,after);p.timer=Math.max(.3,len)+(rand()*.3);}else{p.c.play(clip);p.timer=hold*(.8+rand()*.45);}}}

    const trim=aisleParts.get('wardrobe-case')?.[0]?.material;
    const deskParts=[],rackParts=[],studioParts=new Map(),studio=[];
    const rack=sharedFitting('cradle',-5.8,28.5,rackParts);
    try{batch=studioParts;rooms.vr(booths,!!rack);}
    finally{batch=staticMeshes;}
    // Only isolate surfaces that need the two fixtures above the mats.
    for(const [m,list] of studioParts)if(!m.name.startsWith('ncz-dr-vr-')||m.disableLighting){
     if(!staticMeshes.has(m))staticMeshes.set(m,[]);
     staticMeshes.get(m).push(...list);studioParts.delete(m);
    }
    mergeFittings(studioParts,mesh=>studio.push(mesh));
    // The VR terminal (the owner, 2026-10-28): a dark kiosk on the spot where E opens the VR menu, facing the hallway, with
    // cyan/magenta edge light and a live screen (experience list, scan line, pulsing prompt). Its collision is the
    // 'arcade-terminal' solid; the interaction prompt sits at its screen.
    const terminal=(()=>{const X=-6.85,Z=36,face=-Math.PI/2,dark=mat('kiosk-shell','#121419',{rough:.32,metal:.85}),trim=mat('kiosk-trim','#24272e',{rough:.25,metal:.9});
     const shell=sharedFitting('concourse',X,Z,deskParts);
     const head=shell?new B.TransformNode('kiosk-head',scene):box('kiosk-head',[.2,.86,1.14],[X+.03,1.42,Z],dark,false);
     if(shell){head.parent=target;head.position.set(X+.03,1.42,Z);}
     else{
      box('kiosk-plinth',[.72,.1,1.12],[X,.05,Z],trim,false);
      box('kiosk-pedestal',[.34,.95,.62],[X-.04,.57,Z],dark,false);
     }
     head.rotation.z=.26;
     for(const side of [-1,1]){
      const led=box('kiosk-edge',[.019,.797,.017],[shell ? .147 : .106,0,side*.565],side<0?cyan:magenta,false);
      led.parent=head;
     }
     box('kiosk-halo',[.04,.03,1.0],[X-.07,1.86,Z],cyan,false);
     // The screen: drawn on a canvas each fifth of a second.
     const W=512,H=384,t=new B.DynamicTexture('ncz-vr-terminal-screen',{width:W,height:H},scene,true);textures.push(t);
     const sm=new B.StandardMaterial('ncz-vr-terminal-screen',scene);owned.push(sm);sm.diffuseColor=B.Color3.Black();sm.specularColor=B.Color3.Black();sm.emissiveTexture=t;sm.disableLighting=true;
     // On the head's front face, so it leans back with it.
     const screen=B.MeshBuilder.CreatePlane('kiosk-screen',{width:.98,height:.74},scene);screen.material=sm;screen.parent=head;screen.isPickable=false;
     screen.position.set(.102,.02,0);screen.rotation.y=face;
     // The terminal's own list (hidden experiences such as the Combat Simulator never appear).
     const items=(root.VoidVR?.listed?.()||[]).map(e=>e.title.toUpperCase()).slice(0,4);if(!items.length)items.push('BOTANICAL SANCTUARY','TROPICAL ESCAPE','PRIVATE ESCAPES');let clock=0,redraw=0;
     function draw(){const g=t.getContext();g.fillStyle='#04060b';g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(56,232,255,.55)';g.lineWidth=2;g.strokeRect(9,9,W-18,H-18);
      g.fillStyle='#8dedff';g.font='bold 34px monospace';g.fillText('VR // ARCADE',29,58);
      g.fillStyle='#ff3fb4';g.fillRect(30,72,105,4);
      g.font='bold 24px monospace';items.forEach((it,i)=>{
       const y=119+i*48,hot=Math.floor(clock/1.6)%items.length===i;
       g.fillStyle=hot?'rgba(56,232,255,.23)':'rgba(255,255,255,.05)';g.fillRect(26,y-30,W-52,42);
       g.fillStyle=hot?'#f0ffff':'#bed5dd';g.fillText((hot?'> ':'  ')+it,39,y,W-78);
      });
      for(let i=0;i<10;i++){const h=6+Math.abs(Math.sin(clock*2+i*.9))*22;g.fillStyle=i%2?'#ff3fb4':'#38e8ff';g.fillRect(335+i*15,62-h,10,h);}
      const pulse=.74+.26*Math.sin(clock*4);g.fillStyle='rgba(232,251,255,'+pulse.toFixed(2)+')';g.font='bold 25px monospace';g.fillText('[E] SELECT EXPERIENCE',31,345);
      const sy=(clock*70)%H;g.fillStyle='rgba(56,232,255,.08)';g.fillRect(10,sy,W-20,5);t.update();}
     draw();
     return {tick(dt){clock+=dt;redraw-=dt;if(redraw<=0){redraw=.2;draw();}},screen};})();

    // Bar and lounge: counter, bottles, booths, bartender, patrons.
    const lounge=[],barParts=new Map();
    const counterShell=sharedFitting('oxygen',10,38.47,lounge);
    const banquettes=new Map();
    for(const z of [29.5,32.5]){
     const receivers=[];
     if(sharedFitting('booth',14.5,z,receivers))banquettes.set(z,receivers);
    }
    try{batch=barParts;rooms.bar(!!counterShell,banquettes);}
    finally{batch=staticMeshes;}
    // Pool signs, light cards and unlit hardware with the rest of the room.
    for(const [m,list] of barParts)if(!m.albedoColor){
     if(!staticMeshes.has(m))staticMeshes.set(m,[]);
     staticMeshes.get(m).push(...list);barParts.delete(m);
    }
    mergeFittings(barParts,mesh=>lounge.push(mesh));
    let bartender=null;
    const actorLamps=[];
    function bindBartender(holder){
     bartender=holder;
     if(!actorLamps.length)return;
     const parts=holder.getChildMeshes().filter(m=>m.getTotalVertices());
     for(const lamp of actorLamps)lamp.includedOnlyMeshes=lounge.concat(parts);
     for(const part of parts)part._resyncLightSources?.();
    }   // the oxygen bar: counter, stools, back bar, tanks, masks, lamps, booths (district-rooms.js)
    /* Nyx, the bartender (the owner, 16 Nov 2026: "The bartender NPC needs upgrading"): her own model (district-people.js `model`, made with Meshy from his picture of her: docs/development/MESHY_CHARACTERS.md).
       She never had a model: the game drew its plain stand-in figure for her. That figure is still what stands there if her file cannot be loaded (never another character), and the file is tried again, as for
       Admin and Iris. Same spot, same prompt, same line. She idles, looks about or wipes down now and then, and talks while her line is on screen. */
    {const pos=[10,0,40],who=root.VoidDistrictPeople?.npc('nyx-district'),own=who?.model,A=root.VoidCharacterAssembler,old=characterModel('nyx-district',target,pos,false);
     if(own&&A?.ensureLook&&root.VoidAssets?.instance&&root.VoidCrowd?.clips?.[own]){old?.setEnabled(false);
      const holder=new B.TransformNode('npc-nyx-district',scene);holder.parent=target;holder.position.set(pos[0],0,pos[2]);holder.rotation.y=Math.PI;holder.metadata={character:'nyx-district'};let ctrl=null,node=null,gone=false,talking=false,next=9;
      owned.push({dispose(){gone=true;try{ctrl?.dispose();}catch{}try{node?.dispose();}catch{}holder.dispose();}});
      const tryOwn=attempt=>A.ensureLook(own,scene).then(()=>{if(gone||ctrl)return;const n=root.VoidAssets.instance('crowd:'+own,holder);if(!n)throw Error('model not available');n.scaling.setAll(who.scale||1);node=n;ctrl=root.VoidCrowd.animate(n,own,'idle');old?.setEnabled(false);bindBartender(holder);})
       .catch(()=>{if(gone||scene.isDisposed)return;if(!attempt){old?.setEnabled(true);console.info('[District] Nyx: assets/models/crowd/'+own+'.glb is not available, so her stand-in figure is shown');}if(attempt<8)setTimeout(()=>{if(!gone&&!scene.isDisposed&&!ctrl)tryOwn(attempt+1);},5000+attempt*3000);});
      whenNear(pos[0],pos[2],()=>tryOwn(0));
      // Alternate an opening hand gesture with quieter replies. Never loop a talk clip while waiting for the player.
      let expressive=false,lastIdle='';
      rooms.every(dt=>{
       if(!ctrl||gone)return;
       const now=typeof speech!=='undefined'&&!!speech&&speech.scene!=='transmission'&&
        /^bartender$|^nyx-district$/i.test(speech.lines?.[speech.index]?.who)&&!speech.voice?.ended;
       if(now!==talking){
        talking=now;
        if(now)expressive=!expressive;
        if(now&&expressive&&!speech.lines[speech.index].anim)ctrl.playOnce('talk','idle');
        else ctrl.play('idle');
        next=8+Math.random()*8;return;
       }
       if(talking||ctrl.busy||root.VoidNPCLook?.focused?.(holder))return;
       next-=dt;if(next<=0){
        next=16+Math.random()*16;
        lastIdle=lastIdle==='look'?'wipe':lastIdle==='wipe'?'look':Math.random()<.5?'look':'wipe';
        ctrl.playOnce(lastIdle,'idle');
       }
      });}}
    characterModel('crew-bar1',target,[7,0,36.6],true);characterModel('crew-bar2',target,[14.5,0,30],true);
    plane('bar-menu',2.2,1.2,[16.71,2.4,35],texMat('bar-menu',texture('bar-menu',384,210,(g,W,H)=>{g.fillStyle='#0d0a08';g.fillRect(0,0,W,H);g.fillStyle='#ffb347';g.font='bold 22px monospace';g.fillText('BAR · LOUNGE',16,32);g.font='15px monospace';[['FILTERED AIR, 10 MIN','12'],['VANTOR STOUT','9'],['RECLAIMED-WATER GIN','14'],['SYNTH WHISKEY','18'],['NO CREDIT · NO TABS','']].forEach(([a,b],i)=>{g.fillStyle=i===4?'#9b7bff':'#e8e0d0';g.fillText(a,16,66+i*30);g.fillText(b,W-48,66+i*30);});}),{glow:true}),Math.PI/2);

    // Admin & Iris shop: counter, display cases, shelves, workstation.
    // Interior rebuild, phase E: Blender-made shop fittings. kitAt puts a piece against a wall: `facing` is the way the piece looks, `face` the wall surface behind it,
    // `s` where it starts along the wall (its low end) and `len`/`depth` its size.
    // The active District owns the material and the lights. Never bind a
    // room material to the loader's cached source mesh or to the vestibule.
    const terminalGroups=[[],[]];
    function sharedFitting(name,x,z,receivers){
     const cabinet=trim&&modelInstance?.('district:'+name,target);
     if(!cabinet)return null;
     cabinet.position.set(x,0,z);
     for(const m of cabinet.getChildMeshes().filter(m=>m.getTotalVertices())){
      // Babylon may instantiate the source instead of cloning it. A clone
      // shares its geometry but has its own material binding and lifetime.
      const part=m.sourceMesh?m.sourceMesh.clone(m.name,m.parent,true):m;
      if(part!==m)m.dispose();
      part.material=trim;part.isPickable=false;part.receiveShadows=false;
      receivers.push(part);
     }
     return cabinet;
    }
    const displayMat=texMat('vendor-display',texture('vendor-display',1024,512,g=>paintVendorAtlas(g,kiosks)),{glow:true});
    for(const [i,k] of kiosks.entries()){
     const scanner=k.kit==='scanner_kiosk_1m';
     const cabinet=scanner&&sharedFitting('service-terminal',k.x,k.z,terminalGroups[k.x<10?0:1]);
     const mesh=cabinet||kitAt(k.kit,'+z',k.z-.3,k.x-.3,.6,.6,0,[scanner?'__screen_0':'__sign_0']);
     const panel=(w,h,x,y,z,pitch=0,reader=false)=>{
      const face=plane(k.id+(reader?'-reader':'-display'),w,h,[k.x+x,y,k.z+z],displayMat,Math.PI,true);
      face.rotation.x=pitch;
      const uv=face.getVerticesData(B.VertexBuffer.UVKind);
      for(let j=0;j<uv.length;j+=2){
       uv[j]=(i*340+10+uv[j]*(reader?152:320))/1024;
       uv[j+1]=1-((reader?354:16)+(1-uv[j+1])*(reader?152:320))/512;
      }
      face.setVerticesData(B.VertexBuffer.UVKind,uv);
     };
     if(!mesh){
      box(k.id+'-stand',[.62,1.1,.5],[k.x,.55,k.z],mat('store-kiosk','#24383f'));
      box(k.id+'-case',[.57,.46,.08],[k.x,1.13,k.z+.23],frame);
      panel(.52,.41,0,1.13,.273);
     }else if(scanner){
      panel(.46,.417,0,1.168,.07,Math.atan2(1,.45));
      panel(.129,.148,0,.73,.252,0,true);
     }else panel(.5,.42,-.05,1.36,.305);
    }
    const shopCounter=kitAt('shop_counter_8m','-z',47.75,6,8,1.1),shopKit=!!shopCounter;
    if(shopKit){
     // The till pitches up toward the back of the counter. Follow the face of
     // the tilted glass, leaving clearance for the existing card reader and tray.
     const checkout=texture('counter-register',512,256,g=>{
      g.fillStyle='#071416';g.fillRect(0,0,512,256);
      g.fillStyle='#b9d4d2';g.font='bold 34px monospace';g.fillText('THE DARKNET DISTRICT',28,56);
      g.fillStyle='#5cbabc';g.fillRect(28,78,456,4);
      g.fillStyle='#dae6d6';g.font='bold 68px monospace';g.fillText('READY',34,177);
      g.fillStyle='#d8a459';for(let k=0;k<4;k++)g.fillRect(316+34*k,164-k*18,20,20+k*18);
      g.fillStyle='#84acb0';g.fillRect(28,214,456,8);
     });
     const display=plane('counter-register',.43,.212,[12.47,1.259,47.24],texMat('counter-register',checkout,{glow:true}),0);
     display.rotation.x=Math.atan2(1,.55);
    }
    if(shopKit){for(const x of [8,10,12])kitAt('hall_wall_2m_a','+z',43.2,x,2,.2);   /* the bookshelves gave way to the gun wall (the owner, Nov 2026) */kitAt('shop_gearwall_3m','-z',52.8,11.2,3,.35);kitAt('shop_gearwall_3m','+x',3.2,49.7,3,.35);
     for(const [f,face,list] of [['+z',43.2,[[3.4,'a'],[5.4,'c'],[14.2,'a']]],['-x',16.8,[[43.6,'a'],[45.6,'c'],[47.6,'a'],[49.6,'a']]],['-z',52.8,[[3.2,'a'],[5.2,'d'],[7.2,'a'],[14.2,'b']]]])for(const [at,k] of list)kitAt('hall_wall_2m_'+k,f,face,at,2,.2);
     kitAt('hall_wall_1m','-x',16.8,51.6,1,.2);kitAt('hall_wall_1m','+x',3.2,43.4,1,.2);
     for(const [x,z] of [[8,45.4],[12,45.4],[8,50.2],[12,50.2]]){kitPiece('district:tube_light_2m',[x+1,4.05-.51,z],0,[],{merge:true});if(!low){lightShaft('#a9c8ff',x+1,z,3.5,2.2,true);lightPool('#a9c8ff',3.6,3,[x+1,.036,z],.14);}}}   // the hallway standard: each tube's light hangs in the haze and lies on the floor
    if(!shopKit)box('shop-counter',[8,1.1,1.1],[10,.55,47.2],mat('shop-counter','#1f2228',{rough:.35,metal:.7}));rooms.store();
    // Real glass cases (the owner, Nov 2026: the survival gear boxes looked too boxy): a steel plinth and cap, slim corner posts, clear panes, glass shelves, a cold light strip under the cap.
    {const pane=new B.StandardMaterial('ncz-case-pane',scene);owned.push(pane);pane.diffuseColor=new B.Color3(.04,.07,.09);pane.specularColor=new B.Color3(.6,.66,.72);pane.specularPower=220;pane.alpha=.09;pane.backFaceCulling=false;
     const shelf=new B.StandardMaterial('ncz-case-shelf',scene);owned.push(shelf);shelf.diffuseColor=new B.Color3(.1,.16,.18);shelf.emissiveColor=new B.Color3(.05,.09,.1);shelf.alpha=.32;const cs=mat('case-steel','#14161a',{rough:.4,metal:.85}),strip=glowMat('case-strip','#cfe6ff',1);
     for(let i=0;i<3;i++){const z=44.5+i*2.8,X=16.3;box('display-case-plinth',[1.04,.44,2.24],[X,.22,z],cs);box('display-case-cap',[1.04,.1,2.24],[X,2.53,z],cs);for(const dx of [-.5,.5])for(const dz of [-1.1,1.1])box('display-case-post',[.035,2.06,.035],[X+dx,1.47,z+dz],cs);
      box('display-case-pane',[.012,2.04,2.2],[X-.5,1.46,z],pane,false);for(const dz of [-1.1,1.1])box('display-case-pane',[1,2.04,.012],[X,1.46,z+dz],pane,false);for(let k=1;k<4;k++)box('display-case-shelf',[.94,.014,2.16],[X,.5+k*.5,z],shelf,false);
      box('display-case-strip',[.03,.02,2.1],[X-.44,2.46,z],strip);box('display-case-kick',[1.06,.05,2.26],[X,.025,z],frame);}}
    // The goods of the website's store, in the shop (the owner, Nov 2026): store-apparel and store-survival, from the display sheets made by tools/assets/store/build_atlas.py.
    // One mesh per sheet: every picture is a card cut from the sheet. `face` is the way a card looks; cards never float: shirts hang from a rail, cards stand on the case shelves.
    {const noGlow=mesh=>{for(const l of scene.effectLayers||[])l.addExcludedMesh?.(mesh);};   // self-lit through a white emissive colour: the glow layer would see solid white and bloom the whole shape
     const goods=(name,file,cols,rows,cut,cards)=>{const t=new B.Texture(new URL('assets/textures/store/'+file,base).href,scene);textures.push(t);const m=new B.StandardMaterial('ncz-'+name,scene);owned.push(m);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.disableLighting=true;m.fogEnabled=false;m.backFaceCulling=false;if(cut){t.hasAlpha=true;m.diffuseTexture=t;m.diffuseColor=B.Color3.White();m.emissiveColor=B.Color3.White();m.linkEmissiveWithDiffuse=true;m.useAlphaFromDiffuseTexture=true;m.transparencyMode=B.Material.MATERIAL_ALPHATEST;m.alphaCutOff=.5;}else{m.emissiveTexture=t;t.level=1.45;}
      const pos=[],uv=[],idx=[],nor=[];cards.forEach(([col,row,x,y,z,w,h,face,tilt=0],n)=>{const u0=col/cols+.004,u1=(col+1)/cols-.004,v1=1-row/rows-.004,v0=1-(row+1)/rows+.004,hw=w/2,hh=h/2;
       const c=face==='+z'?[[x+hw,z],[x-hw,z]]:face==='-z'?[[x-hw,z],[x+hw,z]]:face==='-x'?[[x,z+hw],[x,z-hw]]:[[x,z-hw],[x,z+hw]],lean=face==='+z'?[0,tilt]:face==='-z'?[0,-tilt]:face==='-x'?[-tilt,0]:[tilt,0];
       pos.push(c[0][0],y-hh,c[0][1], c[1][0],y-hh,c[1][1], c[1][0]-lean[0],y+hh,c[1][1]-lean[1], c[0][0]-lean[0],y+hh,c[0][1]-lean[1]);uv.push(u0,v0,u1,v0,u1,v1,u0,v1);const q=n*4;idx.push(q,q+1,q+2,q,q+2,q+3);for(let k=0;k<4;k++)nor.push(0,0,1);});
      const mesh=new B.Mesh(name,scene),vd=new B.VertexData();vd.positions=pos;vd.uvs=uv;vd.indices=idx;vd.normals=nor;vd.applyToMesh(mesh);if(cut)noGlow(mesh);return add(mesh,m,[0,0,0],false);};
     const rail=mat('shop-rail','#15171b',{rough:.4,metal:.9}),board=mat('shop-board','#0d0e12',{rough:.8,metal:.2});
     // apparel: the three shirts on a rail along the north wall (each design more than once, as stock hangs), the two stickers and the rag on a board above
     {const z=43.78,tees=[[0,0],[0,1],[1,1]],cards=[];const bar=cyl('shop-apparel-rail',.018,4.0,[5.45,2.02,z],rail,true,8);bar.rotation.z=Math.PI/2;for(const x of [3.5,7.4])box('shop-apparel-bracket',[.04,.04,.36],[x,2.02,z-.17],rail);
      // The shirts are real hanging garments, not pictures (the owner): a draped front and back with body, folds and a little swing on the hanger; the product picture is wrapped on (its
      // cut-out trims the cloth to the shirt's outline) and the folds are shaded into vertex colours, since the shop has no lamp that reaches them.
      {const pos=[],uv=[],idx=[],NX=14,NY=16,W=.6,Hh=.68;let q=31;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;
       for(let i=0;i<8;i++){const x=3.75+i*.49,[c,r]=tees[i%3],yaw=(rnd()-.5)*.5,sway=(rnd()-.5)*.05,ph=rnd()*6,u0=c/3+.004,u1=(c+1)/3-.004,v1=1-r/2-.004,v0=1-(r+1)/2+.004;
        box('shop-hanger',[.3,.012,.012],[x,1.955,z],rail).rotation.y=yaw;box('shop-hanger',[.012,.07,.012],[x,1.99,z],rail);
        for(const side of [1,-1]){const start=pos.length/3;for(let j=0;j<=NY;j++)for(let k=0;k<=NX;k++){const u=k/NX,v=j/NY,a=2*u-1,belly=Math.sqrt(Math.max(0,1-a*a)),drop=1-v;
           const fold=.014*Math.sin(u*17+ph+v*2.2)*(.35+.65*drop)+.008*Math.sin(u*31+ph*2)*drop,depth=(.012+.05*belly*(.55+.45*v))*(side>0?1:-.45)+(side>0?fold:-fold*.5)+sway*drop*drop*4*(side>0?1:1);
           const lx=(.5-u)*W*(1-.04*drop*Math.sin(ph)),lz=depth;pos.push(x+lx*Math.cos(yaw)+lz*Math.sin(yaw),1.62-Hh/2+v*Hh,z+(i%2?.03:0)+lz*Math.cos(yaw)-lx*Math.sin(yaw));uv.push(u0+(u1-u0)*u,v0+(v1-v0)*v);}
         for(let j=0;j<NY;j++)for(let k=0;k<NX;k++){const a=start+j*(NX+1)+k,b=a+1,cc=a+NX+1,d=cc+1;if(side>0)idx.push(a,b,d,a,d,cc);else idx.push(a,d,b,a,cc,d);}}}
       const nor=[];B.VertexData.ComputeNormals(pos,idx,nor);const col=[];for(let n=0;n<nor.length;n+=3){const lit=Math.max(0,nor[n]*-.25+nor[n+1]*.45+Math.abs(nor[n+2])*.86),sh=Math.min(1,.42+.62*lit*lit);col.push(sh,sh*.97,sh*.93,1);}
       const t=new B.Texture(new URL('assets/textures/store/store-apparel.png',base).href,scene);textures.push(t);t.hasAlpha=true;const m=new B.StandardMaterial('ncz-shop-shirts',scene);owned.push(m);m.diffuseTexture=t;m.diffuseColor=B.Color3.White();m.specularColor=B.Color3.Black();m.emissiveColor=B.Color3.White();m.linkEmissiveWithDiffuse=true;   /* self-lit: the colour is the picture times the folds' shading */m.disableLighting=true;m.fogEnabled=false;m.backFaceCulling=false;m.useAlphaFromDiffuseTexture=true;m.transparencyMode=B.Material.MATERIAL_ALPHATEST;m.alphaCutOff=.5;
       const mesh=new B.Mesh('shop-shirts',scene),vd=new B.VertexData();vd.positions=pos;vd.uvs=uv;vd.indices=idx;vd.normals=nor;vd.colors=col;vd.applyToMesh(mesh);mesh.hasVertexAlpha=false;noGlow(mesh);add(mesh,m,[0,0,0],false);}
      box('shop-apparel-board',[2.3,.62,.03],[5.45,2.62,43.44],board);cards.push([1,0,4.75,2.62,43.47,.42,.42,'+z'],[2,0,5.3,2.62,43.47,.42,.42,'+z'],[2,1,5.95,2.62,43.47,.3,.52,'+z']);
      goods('shop-apparel','store-apparel.png',3,2,true,cards);
      box('shop-apparel-light',[3.7,.03,.05],[5.45,2.26,43.62],glowMat('shop-warm-tube','#ffd6a0',.9));if(!low){wallGlow('#ffb45e',5,2.4,[5.45,1.55,43.43],Math.PI,.42);lightPool('#ffb45e',4.6,2,[5.45,.036,44.5],.3);}}
     // The gun wall, where the bookshelves were (the owner's gun-shop reference; the shirts to its left and the survival cases on the far wall are untouched). Each gun is a handful of blocks:
     // [size x,y,z, place x,y,z, material, tilt], standing in the wall's plane on pegs, with a price tag. Below them a shelf of ammunition; a pegboard behind; a pink sign and strips.
     {const gm=mat('shop-gun','#2a2d33',{rough:.38,metal:.85,glow:'#0b0c10'}),poly=mat('shop-gun-poly','#3a3c34',{rough:.75,metal:.1,glow:'#0c0d0a'}),wood=mat('shop-gun-tan','#7a6242',{rough:.7,metal:.1,glow:'#1a140c'}),brass=mat('shop-brass','#b08a3a',{rough:.35,metal:.9}),tag=mat('shop-price-tag','#d8d4c8',{rough:.9,metal:0}),olive=mat('shop-ammo-olive','#2b3324',{rough:.8,metal:.2});
      const GUNS={rifle:[[.26,.07,.04,0,0,0,gm],[.28,.06,.045,.27,0,0,poly],[.16,.022,.022,.49,.005,0,gm],[.24,.06,.035,-.25,-.012,0,poly],[.03,.11,.04,-.385,-.02,0,gm],[.04,.11,.035,-.07,-.085,0,poly,.3],[.045,.16,.03,.04,-.11,0,gm,-.2],[.11,.045,.04,.02,.062,0,gm],[.4,.012,.03,.12,.041,0,gm]],
       smg:[[.22,.075,.045,0,0,0,gm],[.1,.025,.025,.16,0,0,gm],[.035,.2,.028,.02,-.13,0,gm],[.04,.1,.035,-.06,-.085,0,poly,.25],[.18,.018,.018,-.2,.02,0,gm],[.02,.09,.03,-.29,-.012,0,gm],[.03,.08,.03,.09,-.07,0,poly],[.07,.035,.035,-.02,.055,0,gm]],
       shotgun:[[.24,.065,.04,0,0,0,gm],[.42,.026,.026,.33,.012,0,gm],[.36,.024,.024,.3,-.018,0,gm],[.14,.045,.045,.25,-.02,0,wood],[.26,.065,.035,-.25,-.02,0,wood,-.08],[.03,.1,.04,-.385,-.03,0,gm]],
       pistol:[[.19,.035,.028,0,0,0,gm],[.15,.025,.026,-.01,-.028,0,poly],[.045,.1,.028,-.065,-.075,0,poly,.22],[.05,.012,.02,.005,-.05,0,poly]]};
      const gun=(kind,x,y,z,flip=1,k=1)=>{for(const [sx,sy,sz,lx,ly,lz,m,rz=0] of GUNS[kind]){const b=box('shop-gun',[sx*k,sy*k,sz*k],[x+flip*lx*k,y+ly*k,z+lz*k],m);if(rz)b.rotation.z=flip*rz;}};
      const pegTex=texture('shop-pegboard',256,256,(g,W,H)=>{g.fillStyle='#1b1c20';g.fillRect(0,0,W,H);g.fillStyle='#07080a';for(let y=8;y<H;y+=16)for(let x=8;x<W;x+=16){g.beginPath();g.arc(x,y,2.4,0,7);g.fill();}});pegTex.uScale=14;pegTex.vScale=6;const peg=mat('shop-pegboard','#ffffff',{rough:.7,metal:.3});peg.albedoTexture=pegTex;peg.emissiveTexture=pegTex;peg.emissiveColor=new B.Color3(.85,.7,.95);
      const Z=43.47;box('shop-gunwall-board',[5.8,2.5,.03],[11,1.95,43.435],peg);for(const x of [8.1,11,13.9])box('shop-gunwall-post',[.05,2.5,.06],[x,1.95,43.45],gm);
      // Modelled guns (tools/assets/kit/build_kit.py, batch G: shaped parts, round barrels, rails, worn edges) hang where a model is loaded; the block guns above are the fallback.
      const LEN={rifle:.99,smg:.62,shotgun:1.02,pistol:.21},HGT={rifle:.36,smg:.34,shotgun:.14,pistol:.17},real=(kind,x,y)=>!!kitAt('shop_gun_'+kind,'+z',Z-.005,x-LEN[kind]/2,LEN[kind],.055,y-HGT[kind]*.62,[]);
      [[2.85,['rifle','shotgun','rifle','smg']],[2.33,['smg','rifle','shotgun','rifle']],[1.84,['shotgun','smg','rifle','smg']]].forEach(([y,kinds],r)=>kinds.forEach((kind,i)=>{const x=8.85+i*1.42+(r%2?.12:0),flip=(i+r)%2?-1:1;if(!real(kind,x,y))gun(kind,x,y,Z+.03,flip,1.12);for(const dx of [-.16,.16])box('shop-gun-peg',[.014,.014,.06],[x+dx,y-.045,Z],gm);box('shop-price-tag',[.075,.045,.004],[x+flip*.36,y-.17,Z-.01],tag);}));
      for(let i=0;i<7;i++){const x=8.6+i*.78;if(!real('pistol',x,1.4))gun('pistol',x,1.38,Z+.02,i%2?-1:1,1.1);box('shop-gun-peg',[.014,.014,.05],[x,1.345,Z],gm);box('shop-price-tag',[.06,.036,.004],[x+.15,1.27,Z-.01],tag);}
      box('shop-gunwall-shelf',[5.8,.04,.3],[11,1.02,43.58],gm);let q=13;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;for(let x=8.25;x<13.8;){const w=.12+rnd()*.14,h=.07+rnd()*.1;box('shop-ammo',[w,h,.16],[x+w/2,1.04+h/2,43.56+rnd()*.06],rnd()>.55?brass:olive);x+=w+.03+rnd()*.12;}
      box('shop-gunwall-strip',[5.6,.02,.03],[11,.98,43.7],glowMat('shop-pink-strip','#ff3fb4',.95));box('shop-gunwall-strip',[5.6,.02,.03],[11,3.24,43.5],glowMat('shop-pink-strip','#ff3fb4',.95));
      neon('shop-guns-sign',['GUNS'],['#ff5bd0'],1.5,.55,[11,3.62,43.5],Math.PI,undefined,true);if(!low){wallGlow('#ff3fb4',6.4,3.2,[11,2.1,43.5],Math.PI,.26);lightPool('#ff3fb4',6,2.2,[11,.036,44.6],.3);}}
     // survival: all 47 products as lit display cards standing on the three glass cases' shelves along the east wall
     {const cards=[];for(let n=0;n<47;n++){const cs=Math.floor(n/16),k=Math.floor(n%16/4),j=n%4;cards.push([n%8,Math.floor(n/8),16.16,.5+k*.5+.02+.2,44.5+cs*2.8-.78+j*.52,.44,.4,'-x',.03]);}goods('shop-survival','store-survival.jpg',8,6,false,cards);}}
    if(!shopKit){box('shop-shelf',[6.4,2.6,.6],[11,1.3,43.55],frame);for(let k=0;k<4;k++)box('shelf-goods',[5.8,.25,.4],[11,.5+k*.6,43.75],[cyan,amber,violet,magenta][k]);}
    box('admin-workstation',[2,.9,1],[8,.45,50.8],frame);plane('admin-screen',1.6,.9,[8,1.5,51.3],texMat('admin-screen',texture('admin-screen',256,144,(g,W,H)=>{g.fillStyle='#04060a';g.fillRect(0,0,W,H);g.fillStyle='#38e8ff';g.font='12px monospace';for(let i=0;i<9;i++)g.fillText(['> trace sovereign','> relay: tessaly-07','> badge db sync','> iris.status OK','> mainframe 98%','> firewall ACTIVE','> cams 12/12','> vend restock','> _'][i],8,16+i*14);}),{glow:true}),0);
    plane('shop-holo',1.6,2.4,[10,2.6,52.8],adMat('helix'),0);
    // The stock cage behind Admin and Iris (the owner's store references: wire mesh, racks of boxes, a bare tube, a red lamp). The mesh is one picture with holes in it; posts, rails and a padlocked gate frame it.
    {const meshTex=texture('shop-mesh',256,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='rgba(58,62,70,1)';g.lineWidth=2.2;for(let k=0;k<=4;k++){const q=k*W/4;g.beginPath();g.moveTo(q,0);g.lineTo(q,H);g.stroke();g.beginPath();g.moveTo(0,q);g.lineTo(W,q);g.stroke();}});meshTex.hasAlpha=true;meshTex.uScale=13.4/.4;meshTex.vScale=3.3/.4;   // a 10 cm mesh
     const meshMat=new B.StandardMaterial('ncz-shop-mesh',scene);owned.push(meshMat);meshMat.diffuseTexture=meshTex;meshMat.opacityTexture=meshTex;meshMat.emissiveColor=new B.Color3(.05,.055,.065);meshMat.specularColor=new B.Color3(.12,.12,.13);meshMat.backFaceCulling=false;
     const cageSteel=mat('shop-cage-steel','#15171b',{rough:.5,metal:.8}),card=mat('shop-cardboard','#6a5236',{rough:.95,metal:0}),crate=mat('shop-crate','#1c2a22',{rough:.8,metal:.2}),Z=51.75;
     const sheet=plane('shop-storage-mesh',13.4,3.3,[10,1.7,Z],meshMat,0);
     for(let x=3.3;x<=16.71;x+=2.233)box('shop-cage-post',[.07,3.4,.07],[x,1.7,Z],cageSteel);for(const y of [.06,1.2,3.37])box('shop-cage-rail',[13.4,.06,.06],[10,y,Z],cageSteel);
     box('shop-cage-gate',[.06,2.1,.09],[14.62,1.05,Z-.03],cageSteel);box('shop-cage-gate',[.06,2.1,.09],[15.58,1.05,Z-.03],cageSteel);box('shop-cage-gate',[1.02,.06,.09],[15.1,2.1,Z-.03],cageSteel);box('shop-cage-lock',[.09,.12,.06],[14.7,1.05,Z-.07],mat('shop-padlock','#8a7a3a',{rough:.4,metal:.9}));
     plane('shop-cage-sign',.7,.26,[15.1,2.36,Z-.06],texMat('shop-cage-sign',texture('shop-cage-sign',256,96,(g,W,H)=>{g.fillStyle='#0a0b0e';g.fillRect(0,0,W,H);g.strokeStyle='#ff4a36';g.lineWidth=4;g.strokeRect(4,4,W-8,H-8);g.fillStyle='#ff4a36';g.font='bold 34px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('STAFF ONLY',W/2,H/2+2);}),{glow:true}),0);   // a plane's front is -z: it faces the counter
     // racks of stock against the back wall, inside the cage
     let q=77;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;
     for(const x0 of [10.1,12.3]){for(const dx of [0,2.2])box('shop-rack',[.05,2.5,.5],[x0+dx,1.25,52.42],cageSteel);for(const y of [.25,.95,1.65,2.35]){box('shop-rack',[2.2,.04,.5],[x0+1.1,y,52.42],cageSteel);
       let x=x0+.12;while(x<x0+2.0){const w=.26+rnd()*.34,h=.22+rnd()*.3,d=.3+rnd()*.14;if(x+w>x0+2.14)break;if(y<2.3||h<.4)box('shop-stock',[w,h,d],[x+w/2,y+.02+h/2,52.42],rnd()>.3?card:crate);x+=w+.03+rnd()*.1;}}}
     for(const [x,z,w,h,up] of [[15.9,52.2,.6,.5,0],[16.1,52.25,.46,.36,.5],[14.9,52.5,.5,.4,0]])box('shop-stock',[w,h,.42],[x,up+h/2+.03,z],card);
     // The west half of the cage is a repair bench (the owner's workstation reference): a long bench against the back wall with a cutting mat and tools, parts bins and instruments on a shelf, two monitors, a pink work light.
     {const bz=52.42,top=mat('shop-bench-top','#17181c',{rough:.6,metal:.5}),pink=glowMat('shop-bench-pink','#ff4fb8',.85),screen=(name,w,h,p,draw)=>plane(name,w,h,p,texMat(name,texture(name,256,Math.round(256*h/w),draw),{glow:true}),0);
      box('shop-bench',[6.2,.06,.66],[6.6,.92,bz],top);for(const x of [3.6,5.6,7.6,9.6])for(const dz of [-.28,.28])box('shop-bench-leg',[.06,.9,.06],[x,.45,bz+dz],cageSteel);box('shop-bench-shelf',[6.2,.04,.3],[6.6,1.55,52.62],top);box('shop-bench-shelf',[6.2,.04,.3],[6.6,2.15,52.62],top);for(const x of [3.55,6.6,9.65])box('shop-bench-upright',[.05,1.3,.3],[x,1.55,52.62],cageSteel);
      box('shop-bench-light',[5.6,.03,.04],[6.6,1.5,52.5],pink);lightPool('#ff4fb8',5.4,.9,[6.6,.955,bz],.3);
      // the cutting mat and what lies on it, as one picture seen from above
      {const t=texture('shop-bench-mat',512,128,(g,W,H)=>{g.fillStyle='#17352e';g.fillRect(0,0,W,H);g.strokeStyle='rgba(120,200,170,.35)';g.lineWidth=1;for(let x=0;x<W;x+=16){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}for(let y=0;y<H;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
        let q=91;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;for(const [x,y,w,h] of [[60,30,70,46],[300,60,54,36],[420,24,60,40]]){g.fillStyle='#143a22';g.fillRect(x,y,w,h);g.fillStyle='#0b0c0e';for(let n=0;n<7;n++)g.fillRect(x+6+rnd()*(w-22),y+5+rnd()*(h-16),8+rnd()*10,5+rnd()*6);g.fillStyle='#c9a64a';for(let n=0;n<10;n++)g.fillRect(x+3+n*(w-8)/10,y+h-4,2,3);}
        g.fillStyle='#b8bcc4';g.beginPath();g.arc(200,64,20,0,7);g.fill();g.fillStyle='#17352e';g.beginPath();g.arc(200,64,9,0,7);g.fill();g.fillStyle='#c0392b';g.fillRect(140,84,52,9);g.fillRect(140,98,52,9);g.fillStyle='#9aa0a8';g.fillRect(192,88,30,5);g.fillRect(192,99,30,5);g.fillStyle='#d8dce4';g.fillRect(250,20,44,6);g.fillStyle='#e8e8ec';g.fillRect(380,90,60,8);g.fillStyle='#ff4fb8';g.fillRect(432,90,8,8);});
       const m=new B.StandardMaterial('ncz-shop-bench-mat',scene);owned.push(m);m.diffuseTexture=t;m.emissiveTexture=t;m.emissiveColor=new B.Color3(.45,.45,.45);m.specularColor=new B.Color3(.05,.05,.05);add(B.MeshBuilder.CreateGround('shop-bench-mat',{width:2.6,height:.56},scene),m,[6.9,.953,bz-.02]);}
      // instruments: a bench supply, a soldering station, a meter, a small scope; a magnifier on an arm; a spool; a tool rack
      box('shop-bench-psu',[.34,.26,.3],[4.6,1.7,52.62],mat('shop-instrument','#c9c6bd',{rough:.6,metal:.2}));screen('shop-psu-face',.3,.13,[4.6,1.75,52.465],(g,W,H)=>{g.fillStyle='#120606';g.fillRect(0,0,W,H);g.fillStyle='#ff3a2a';g.font='bold '+Math.round(H*.42)+'px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('12.00 V',W/2,H*.28);g.fillText('0.000 A',W/2,H*.74);});
      box('shop-bench-solder',[.3,.2,.28],[8.7,1.05,bz+.1],cageSteel);screen('shop-solder-face',.16,.09,[8.7,1.08,bz-.045],(g,W,H)=>{g.fillStyle='#04100c';g.fillRect(0,0,W,H);g.fillStyle='#7ff0ff';g.font='bold '+Math.round(H*.7)+'px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('350°C',W/2,H/2);});{const iron=cyl('shop-solder-iron',.012,.3,[9.05,1.08,bz],cageSteel,true,6);iron.rotation.z=.9;}
      box('shop-bench-meter',[.16,.05,.28],[4.2,.975,bz-.08],mat('shop-meter','#7a1612',{rough:.6,metal:.1}));screen('shop-meter-face',.12,.07,[4.2,1.003,bz-.16],(g,W,H)=>{g.fillStyle='#9fb09a';g.fillRect(0,0,W,H);g.fillStyle='#10140f';g.font='bold '+Math.round(H*.7)+'px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('0.000',W/2,H/2);}).rotation.x=Math.PI/2;
      box('shop-bench-scope',[.3,.22,.26],[5.2,1.7,52.62],cageSteel);screen('shop-scope-face',.2,.13,[5.16,1.71,52.485],(g,W,H)=>{g.fillStyle='#03120c';g.fillRect(0,0,W,H);g.strokeStyle='#58ffb0';g.lineWidth=3;g.beginPath();for(let x=0;x<=W;x+=4){const y=H/2+Math.sin(x*.09)*H*.3*(x>W*.4&&x<W*.6?.2:1);x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
      {const arm=cyl('shop-bench-arm',.012,.42,[6.2,1.17,bz+.12],cageSteel,true,6);arm.rotation.x=-.35;const lens=cyl('shop-bench-lens',.11,.012,[6.2,1.37,bz+.02],mat('shop-lens','#9fd8e8',{rough:.05,metal:.2,alpha:.35}),false,20);lens.rotation.x=.5;const rim=add(B.MeshBuilder.CreateTorus('shop-bench-lens-rim',{diameter:.22,thickness:.016,tessellation:20},scene),cageSteel,[6.2,1.37,bz+.02]);rim.rotation.x=.5;}
      {const spool=cyl('shop-bench-spool',.05,.05,[7.6,.98,bz+.1],mat('shop-spool','#a8281e',{rough:.5,metal:.3}),true,12);for(let k=0;k<7;k++)cyl('shop-bench-driver',.008,.16,[9.3+k*.035,1.03,bz+.2],k%2?cageSteel:mat('shop-driver','#d8a020',{rough:.5,metal:.3}),true,6);box('shop-bench-driver-rack',[.3,.05,.06],[9.4,.975,bz+.2],cageSteel);}
      // parts bins on the lower shelf: rows of small clear drawers with labels, as one picture
      screen('shop-bench-bins',2.6,.5,[7.4,1.83,52.47],(g,W,H)=>{g.fillStyle='#0a0b0f';g.fillRect(0,0,W,H);const names=['RES','CAP','IC','DIODE','LED','CONN','SWITCH','XTAL','MISC','FUSE','REG','MOSFET'];for(let r=0;r<2;r++)for(let c=0;c<6;c++){const x=4+c*(W-8)/6,y=3+r*(H-6)/2,w=(W-8)/6-4,h=(H-6)/2-4;g.fillStyle='rgba(120,130,160,.28)';g.fillRect(x,y,w,h);g.strokeStyle='rgba(200,210,235,.5)';g.lineWidth=1;g.strokeRect(x,y,w,h);g.fillStyle='rgba(220,190,90,.5)';g.fillRect(x+3,y+h*.5,w-6,h*.42);g.fillStyle='#d8d2c0';g.fillRect(x+w*.2,y+3,w*.6,h*.3);g.fillStyle='#16161a';g.font='bold '+Math.round(h*.24)+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(names[r*6+c],x+w/2,y+3+h*.16);}});
      // two monitors on the upper shelf: a board layout and a terminal
      box('shop-bench-monitor',[1.0,.6,.04],[5.3,2.5,52.7],cageSteel);screen('shop-bench-screen-a',.94,.54,[5.3,2.5,52.675],(g,W,H)=>{g.fillStyle='#070a12';g.fillRect(0,0,W,H);g.strokeStyle='#ff4fd0';g.lineWidth=1.5;let q=5;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;for(let n=0;n<34;n++){const x=W*.3+rnd()*W*.62,y=H*.14+rnd()*H*.72;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*60,y);g.lineTo(x+(rnd()-.5)*60,y+(rnd()-.5)*50);g.stroke();}g.strokeStyle='#58e8ff';g.strokeRect(W*.52,H*.36,W*.16,H*.26);g.fillStyle='#58e8ff';g.font='9px Consolas,monospace';for(let n=0;n<9;n++)g.fillText(['U1 MCU','U2 PMIC','J1 USB-C','Y1 XTAL','C14 10u','R7 4k7','D2 TVS','L1 2u2','TP3'][n],8,22+n*13);});
      box('shop-bench-monitor',[.9,.5,.04],[8.2,2.48,52.7],cageSteel);screen('shop-bench-screen-b',.84,.44,[8.2,2.48,52.675],(g,W,H)=>{g.fillStyle='#04080a';g.fillRect(0,0,W,H);g.fillStyle='#38e8c8';g.font='10px Consolas,monospace';['> flash v1-device 0x08000000','> verify ...... OK','> probe swd: 1 target','> bench psu 12.00V 0.000A','> queue: 3 repairs'].forEach((t,i)=>g.fillText(t,8,18+i*14));g.strokeStyle='#38e8c8';g.beginPath();for(let x=0;x<W;x+=3){const y=H*.82-Math.abs(Math.sin(x*.07))*H*.2*((x*7)%13/13);x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
      // a stool pushed under the bench
      cyl('shop-bench-stool',.19,.06,[6.9,.62,51.98],mat('shop-stool','#141218',{rough:.7,metal:.1}),true,14);cyl('shop-bench-stool-leg',.03,.6,[6.9,.3,51.98],cageSteel,true,8);}
     box('hall-door-lamp-body',[.5,.2,.1],[12.7,2.95,52.74],mat('hall-lamp-cage','#14171c',{rough:.5,metal:.8}));{const r=mat('hall-lamp-red','#4a0c08',{glow:'#ff1438',rough:.4});r.emissiveIntensity=2.2;box('hall-door-lamp',[.38,.12,.06],[12.7,2.95,52.69],r);}
     if(shopKit)kitPiece('district:tube_light_2m',[11.4,4.05-.51,52.3],0,[],{merge:true});if(typeof lightPool==='function')lightPool('#ff1438',3,1.6,[12.7,.034,52.2],.4);}
    // Admin and Iris as real figures (the owner, Nov 2026; they were box figures). Built from the character assembler's bodies, hair and gear, the nearest the game's own parts come to his references:
    // Admin an older man with swept silver hair in a dark jacket, NO eyewear in the store; Iris a humanoid android with a white bob, a high collar and armour plates. They stand where they stood,
    // facing the customer; if the assembler or a part is missing, the old figure is built instead. Only their looks change: names, positions, dialogue and interactions are untouched.
    // Counter tubes stay in the room when staff go on visits. Limit their
    // contribution to the actual actor, including the temporary assembled look.
    let admitted=false,inMeeting=false;
    const briefSeats={admin:[6.04,61.34],iris:[6.04,63.66]};
    function staffLight(id,holder){
     if(!shopKit||low&&!inMeeting)return;
     const receivers=holder.getChildMeshes().filter(m=>m.getTotalVertices());
     if(!receivers.length)return;
     const x=id==='admin'?9:13;
     for(const [z,color,power] of [[45.4,'#ffe2c9',27],[50.2,'#b2d9ff',12]]){
      const name='ncz-shop-staff-'+id+'-'+z;
      let lamp=lights.find(l=>l.name===name);
      if(!lamp){
       lamp=new B.PointLight(name,v(x,3.44,z),scene);
       lamp.parent=districtRoot;lamp.diffuse=B.Color3.FromHexString(color);
       lamp.range=5.8;lamp.renderPriority=2;
       lights.push(lamp);
      }
      const front=z===45.4;
      lamp.position.set(inMeeting?(front?4.48:7.28):x,inMeeting?(front?2.52:3.1):3.44,inMeeting?briefSeats[id][1]:z);
      lamp.intensity=inMeeting?power*(low ? .3 : 1.18):power;
      lamp.includedOnlyMeshes=receivers;
     }
     // Late lights append to Babylon's per-mesh list. Restore priority order
     // once, or a speech surface can miss its second light at the eight-light cap.
     for(const mesh of receivers)mesh._resyncLightSources?.();
    }
    const staffActors={};   /* Admin and Iris as built here: the scanning house rule below walks one of them to the player */
    {const staff=(id,pos,appearance)=>{const A=root.VoidCharacterAssembler,V=root.VoidCharacterAppearance;if(!A||!V?.validate?.(appearance)){characterModel(id,target,pos,false);return;}
      const holder=new B.TransformNode('npc-'+id,scene);holder.parent=target;holder.position.set(pos[0],0,pos[2]);holder.rotation.y=Math.PI;holder.metadata={character:id};let made=null,gone=false;owned.push({dispose(){gone=true;try{made?.dispose();}catch{}holder.dispose();}});staffActors[id]={holder,home:[pos[0],pos[2]],play(c){try{made?.play?.(c);}catch{}},get ready(){return !!made&&!gone;}};
      let ownShown=false;const viaLook=()=>A.build(appearance,holder,{scene,clip:'idle'}).then(c=>{if(gone||ownShown){c.dispose();return;}made=c;staffLight(id,holder);}).catch(()=>{if(!gone&&!ownShown)characterModel(id,target,pos,false);});
      /* A member of staff with a model of their own (district-people.js `model`: Admin, made with Meshy from the owner's pictures) is drawn from that file; the creator look is the fallback. */
      const who=root.VoidDistrictPeople?.npc(id),own=who?.model;
      /* If the model is not there yet (a slow or interrupted download) the creator look stands in, and the model is tried again until it arrives: the owner, 15 Nov 2026,
         saw the old Admin and Iris because one failed attempt used to settle it for the whole visit. */
      const tryOwn=attempt=>A.ensureLook(own,scene).then(()=>{if(gone||ownShown)return;const node=root.VoidAssets.instance('crowd:'+own,holder);if(!node)throw Error('model not available');node.scaling.setAll(who.scale||1);const ctrl=root.VoidCrowd.animate(node,own,'idle'),old=made;ownShown=true;
        if(id==='iris')root.VoidTeaDuo?.attachGaze(node,()=>staffActors.iris.visitLook?.()||null);
        made={play:c=>ctrl.play(c),dispose(){try{ctrl.dispose();}catch{}node.dispose();}};try{old?.dispose();}catch{}staffLight(id,holder);}).catch(()=>{if(gone||scene.isDisposed)return;if(!attempt)viaLook();if(attempt<8)setTimeout(()=>{if(!gone&&!scene.isDisposed&&!ownShown)tryOwn(attempt+1);},5000+attempt*3000);});
      whenNear(pos[0],pos[2],()=>{if(own&&root.VoidAssets&&root.VoidCrowd?.clips?.[own])tryOwn(0);else viaLook();});};
     if(state?.story?.flags?.adminOccupied!==true)staff('admin',[8,0,48.6],root.VoidDistrictPeople?.npc('admin')?.appearance||{v:1,base:'male',look:'district-smuggler',hair:'short03',hairColor:'silver',clothingColor:'graphite',accessories:[]});
     staff('iris',[12.5,0,48.6],root.VoidDistrictPeople?.npc('iris')?.appearance||{v:1,base:'female',look:'fixer-01',hair:'bob02',hairColor:'silver',clothingColor:'black',accessories:['gear-collar','gear-shoulders','gear-chest']})   /* one record (district-people.js) draws the figure AND the profile portrait, so they can never differ */;}

    // Outer machines stream on approach. Their fallbacks can arrive after
    // the room merge, so batch each set of shelving and stock at assembly.
    const pendingCases=[];
    let lightCase;
    function mergeFittings(parts,receive){
     for(const [material,list] of parts){
      const mesh=list.length===1?list[0]:B.Mesh.MergeMeshes(list,true,true,undefined,false,false);
      if(!mesh)continue;
      if(list.length>1){
       mesh.parent=parent;mesh.material=material;mesh.isPickable=false;
      }
      receive(mesh,material);
     }
    }
    function buildCase(i,x,z){
     const receivers=[],shell=sharedFitting('dispenser',x,z,receivers);
     const parts=new Map(),previous=batch;
     try{batch=parts;rooms.machine(i,x,z,POD_VENDING,!!shell);}
     finally{batch=previous;}
     mergeFittings(parts,(mesh,material)=>{
      if(material.name==='ncz-dr-vending-cap')receivers.push(mesh);
      if(material.name==='ncz-dr-vending-stock'){
       mesh.name='district-stock-'+i;receivers.push(mesh);
      }
     });
     const header=rooms.header(i,x,z);
     if(shell)header.setParent(shell);
     const cabinet={i,x,z,receivers};
     if(lightCase)lightCase(cabinet);else pendingCases.push(cabinet);
    }
    // Vending alcove: three lit machines.
    // Machines (reference: glass fronts over lit shelves of goods, a payment panel at the side, a bright top light).
    for(let i=0;i<3;i++){const z=47.6+i*1.9,x=-6.3;
     // The dispensary machine is always the built one (the owner, 16 Nov 2026: it was a flat picture laid over a machine). The other two are the licensed Neon Urban Utility machine
     // (Astral-3D; docs/VOID_RUNNER_ASSET_LICENSES.md) where that file is present, and the same built machine with their own stock where it is not.
     if(i===1||!request){
      const n=i===1?null:instance('vending-neon',[-6.4,0,z],Math.PI/2);
      if(n)rooms.header(i,x,z,n);else buildCase(i,x,z);
     }else{
      const home=target,key='district:vending-neon';
      whenNear(x,z,()=>{
       const place=()=>{const n=modelInstance(key,home);if(!n)return false;n.position.set(-6.4,0,z);n.rotation.y=Math.PI/2;rooms.header(i,x,z,n);return true;};
       if(place())return;
       const off=root.VoidAssets.onLoaded((id,ok)=>{if(id!==key)return;off();if(disposed||ok&&place())return;
        const previous=target;try{target=home;buildCase(i,x,z);}finally{target=previous;}});
       owned.push({dispose:off});request(key);
      });
     }
    }
    rooms.alcove();box('vend-bin',[.5,.8,.5],[-3.6,.4,52],pipe);

    // Sleep pods: two stacked rows with ring-lit hatches and numbers.
    // Capsules (reference: rounded pods with glowing oval hatches, glass, a warm-lit bed inside).
    const podGlass=glass('pod-glass','#a8dcff',.1),mattress=mat('pod-mattress','#2a2530',{rough:.9,metal:0});
    // All ten capsules reuse the owner's Tesana Sleeping Pod geometry and its CC0 ambientCG materials.
    // Neutral, non-emitting shell and linens. Only the active berth needs a real lamp.
    const podPaint=mat('tesana-pod-paint','#0f0e13',{rough:.42,metal:.45}),podFabric=mat('tesana-pod-fabric','#2c2534',{rough:.96,metal:0}),podRib=mat('tesana-pod-rib','#17151e',{rough:.4,metal:.2})   /* dark shells and bedding (the owner, 2026-11-13: the pods were almost white; things should be dark, with coloured light as the accent) */,podVent=mat('tesana-pod-vent','#20263b',{rough:.7,metal:.35}),podFacade=mat('tesana-pod-facade','#0c0b10',{rough:.5,metal:.45});   // The owner, Nov 2026 (later): the pods were still too light. Dark panels; the light comes from the rings, strips and lamps.
    // Neutral woven cloth with double binding and box stitching. Light from the
    // room and practicals is applied by the PBR material, never painted on it.
    podFabric.albedoColor=B.Color3.White();
    podFabric.albedoTexture=texture('pod-quilt',512,512,(g,w,h)=>{
     g.fillStyle='#646769';g.fillRect(0,0,w,h);
     for(let j=0;j<h;j+=3){
      g.fillStyle='rgba(215,217,210,.042)';g.fillRect(0,j,w,1);
      g.fillStyle='rgba(15,16,19,.07)';g.fillRect(j,0,1,h);
     }
     g.fillStyle='#34363d';g.fillRect(0,0,39,h);
     g.fillStyle='#957552';g.fillRect(28,0,5,h);
     g.beginPath();g.rect(9,9,w-18,h-18);g.rect(14,14,w-28,h-28);
     for(let i=1;i<4;i++){g.moveTo(w*i/4,14);g.lineTo(w*i/4,h-14);}
     for(let i=1;i<6;i++){g.moveTo(14,h*i/6);g.lineTo(w-14,h*i/6);}
     g.lineWidth=3;g.strokeStyle='rgba(16,18,23,.5)';g.stroke();
     g.lineWidth=1;g.strokeStyle='rgba(205,200,190,.55)';g.setLineDash([3,2]);g.stroke();
    });
    if(!low)for(const [material,file,scale,level] of [[podPaint,'paintedmetal003-normal.jpg',1,.18],[podFabric,'fabric062-normal.jpg',3,.25]]){const t=new B.Texture(new URL('assets/textures/tesana-pod/'+file,base).href,scene);t.uScale=scale;t.vScale=scale;t.level=level;material.bumpTexture=t;textures.push(t);}
    // The pod's front: one solid panel with an oval window cut out (in the y–z plane, facing the room).
    function ovalPanel(p,width,height,rz,ry,material=podShell){const pos=[],idx=[],n=40;for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),reach=Math.min(width/2/Math.max(Math.abs(c),1e-6),height/2/Math.max(Math.abs(s),1e-6));pos.push(0,s*ry,c*rz,0,s*reach,c*reach);if(k<n){const q=k*2;idx.push(q,q+1,q+2,q+1,q+3,q+2,q,q+2,q+1,q+1,q+2,q+3);}}
     const mesh=new B.Mesh('pod-front',scene),vd=new B.VertexData();vd.positions=pos;vd.indices=idx;// Faces the room (+x) on both windings, so it lights like the rest of the shell.
     vd.normals=pos.map((_,k)=>k%3===0?1:0);const uvs=[];for(let k=0;k<pos.length;k+=3)uvs.push(pos[k+2]/width+.5,pos[k+1]/height+.5);vd.uvs=uvs;vd.applyToMesh(mesh);return add(mesh,material,p);}
    const podVendMat=texMat('tesana-pod-vend',texture('tesana-pod-vend',640,420,drawPodVending),{glow:true});
    // The capsule's lining (the owner's pod references, Nov 2026): dark worn metal panels, scratched and grimy, washed faintly pink by the pod's own light; amber accent strips; a fan vent in the ceiling.
    const podLining=mat('tesana-pod-lining','#ffffff',{rough:.5,metal:.3});{const t=texture('tesana-pod-lining',512,512,(g,W,H)=>{let q=4242;const rnd=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;
      const base=g.createLinearGradient(0,0,0,H);base.addColorStop(0,'#494b4c');base.addColorStop(1,'#303335');g.fillStyle=base;g.fillRect(0,0,W,H);
      for(let n=0;n<70;n++){g.fillStyle='rgba('+(rnd()>.5?'24,25,26':'140,143,144')+','+(.04+rnd()*.07)+')';g.beginPath();g.ellipse(rnd()*W,rnd()*H,20+rnd()*90,10+rnd()*50,rnd()*3,0,7);g.fill();}
      for(let n=0;n<9;n++){const x=rnd()*W,len=60+rnd()*220,w=6+rnd()*18,d=g.createLinearGradient(0,0,0,len);d.addColorStop(0,'rgba(20,14,24,.4)');d.addColorStop(1,'rgba(20,14,24,0)');g.save();g.translate(x,rnd()*H*.5);g.fillStyle=d;g.fillRect(0,0,w,len);g.restore();}
      g.lineCap='round';for(let n=0;n<120;n++){const x=rnd()*W,y=rnd()*H,a=rnd()*6.3,l=6+rnd()*rnd()*120;g.strokeStyle=rnd()>.35?'rgba(215,215,210,'+(.1+rnd()*.3)+')':'rgba(24,16,30,'+(.15+rnd()*.3)+')';g.lineWidth=.6+rnd();g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}
      g.strokeStyle='rgba(18,12,22,.8)';g.lineWidth=5;g.strokeRect(9,9,W-18,H-18);g.strokeStyle='rgba(190,176,204,.35)';g.lineWidth=1.5;g.strokeRect(13,13,W-26,H-26);
      for(const [x,y] of [[26,26],[W-26,26],[26,H-26],[W-26,H-26],[W/2,26],[W/2,H-26]]){g.fillStyle='#2a2230';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.fillStyle='rgba(200,190,214,.5)';g.beginPath();g.arc(x-1.5,y-1.5,2.2,0,7);g.fill();}});
     podLining.albedoTexture=t;}
    const podAmber=glowMat('tesana-pod-amber','#ffb45a',.95);
    // What the player can click from inside a pod (world-integration.js asks podPick where the pointer is): the music player, the light panel, the vending unit, the exit sign.
    const podTouch=(mesh,index,kind)=>{mesh.isPickable=true;mesh.metadata={podTouch:{index,kind}};return mesh;};
    const drawPodExit=(g,hot)=>{const W=512,H=96;g.clearRect(0,0,W,H);g.fillStyle=hot?'rgba(10,52,28,.8)':'rgba(8,10,16,.94)';g.beginPath();g.roundRect?g.roundRect(4,8,W-8,H-16,14):g.rect(4,8,W-8,H-16);g.fill();g.strokeStyle=hot?'rgba(120,255,170,1)':'rgba(214,236,226,.7)';g.lineWidth=hot?4:2;g.stroke();
     g.textAlign='center';g.textBaseline='middle';g.font='700 48px Arial,Helvetica,sans-serif';g.shadowColor=hot?'#58ff9a':'transparent';g.shadowBlur=hot?18:0;g.fillStyle=hot?'#eafff1':'rgba(240,248,244,1)';g.fillText('EXIT THE POD',W/2,H/2+2);g.shadowBlur=0;};
    const podExitTex=texture('tesana-pod-exit',512,96,g=>drawPodExit(g,false));podExitTex.hasAlpha=true;const podExitMat=texMat('tesana-pod-exit',podExitTex,{glow:true,alpha:true});podExitMat.backFaceCulling=true;podExitTex.level=1.35;let podExitHot=false;
    const podPick=(x,y)=>{   // (x, y) is where the pointer is in the window. The game's picture is drawn smaller than the window and stretched whenever the quality setting says so, so the point is first brought to the picture's own size: without this a click landed beside what was drawn.
     {const eng=scene.getEngine(),k=eng.getHardwareScalingLevel?.()||1,W=root.innerWidth,H=root.innerHeight;if(W>0&&H>0){x=x*eng.getRenderWidth()/W*k;y=y*eng.getRenderHeight()/H*k;}}   // the picture is drawn on its own surface and stretched over the whole window (babylon-integration.js)
     const hit=scene.pick(x,y,m=>!!m.metadata?.podTouch,false,scene.activeCamera);if(!hit?.hit)return null;const uv=hit.getTextureCoordinates?.();return {...hit.pickedMesh.metadata.podTouch,u:uv?uv.x:.5,v:uv?1-uv.y:.5,distance:hit.distance};};
    const podHover=kind=>{const hot=kind==='exit';if(hot===podExitHot)return;podExitHot=hot;drawPodExit(podExitTex.getContext(),hot);podExitTex.update();};
    if(root.VoidNeoChinatown){root.VoidNeoChinatown.podPick=podPick;root.VoidNeoChinatown.podHover=podHover;}
    // Shared backlit equipment plates. One small atlas replaces ten private signs.
    const berthNumbers=texMat('berth-index',texture('berth-index',512,512,g=>{
     g.fillStyle='#13191e';g.fillRect(0,0,512,512);
     for(let i=0;i<10;i++){
      const x=(i%2)*256,y=Math.floor(i/2)*102;
      g.fillStyle='#809394';g.fillRect(x+9,y+10,238,82);
      g.fillStyle='#0b1013';g.fillRect(x+11,y+12,234,78);
      g.fillStyle='#bdc6c3';g.font='bold 21px Consolas,monospace';g.fillText('POD',x+34,y+46);
      for(let k=0;k<4;k++)g.fillRect(x+34+k*10,y+58,6,14);
      g.fillStyle='#f7f4e9';g.font='bold 85px Consolas,monospace';g.fillText(String(i+1).padStart(2,'0'),x+98,y+78);
      g.fillStyle=(i%2)?'#f389b8':'#ffc266';g.fillRect(x+218,y+30,7,42);
     }
    }),{glow:true});
    // Elliptical hatch section in the original capsule coordinates. Narrow
    // diffuser in a compressible black gasket, edge rolled over the glass.
    const hatchProfile=(section,shaded=false)=>{
     const steps=low?48:80,n=section.length,vd=new B.VertexData(),p=[],uv=[],idx=[],colors=[];
     for(let a=0;a<=steps;a++){
      const t=a*Math.PI*2/steps,c=Math.cos(t),s=Math.sin(t);
      for(let b=0;b<n;b++){
       const [dx,dr,value=1]=section[b];
       p.push(dx,(.575+dr)*s,(.95+dr)*c);
       uv.push(a/steps*6,b/(n-1));if(shaded)colors.push(value,value,value,1);
       if(a<steps&&b+1<n){const q=a*n+b;idx.push(q,q+n,q+1,q+1,q+n,q+n+1);}
      }
     }
     vd.positions=p;vd.indices=idx;vd.uvs=uv;if(shaded)vd.colors=colors;vd.normals=[];
     B.VertexData.ComputeNormals(p,idx,vd.normals);
     // Match normals across the UV seam at three o'clock.
     for(let i=0;i<n*3;i++){
      const j=steps*n*3+i;
      vd.normals[i]=vd.normals[j]=(vd.normals[i]+vd.normals[j])*.5;
     }
     return vd;
    };
    const liner=mat('berth-seal','#52565b',{rough:.54,metal:.38});liner.backFaceCulling=false;
    const housing=hatchProfile([[-.148,.098,.2],[.082,.098,.43],[.112,.079,1],[.115,.026,.66],[.102,.018,.14],[.093,.012,.12],[.09,-.041,.34],[.067,-.052,.85],[-.095,-.052,.31],[-.119,-.038,1],[-.121,.037,.46],[-.15,.055,.21]],true);
    const outerStrip=hatchProfile([[.117,.017],[.123,.011],[.123,-.007],[.116,-.016],[.115,.017]]);
    const innerStrip=hatchProfile([[-.123,-.019],[-.127,-.013],[-.127,.007],[-.123,.009],[-.123,-.019]]);
    framed=[];   // the ten pods, their ladder and ceiling panels: built in the west room's coordinates, then moved to the back wall below
    for(let row=0;row<2;row++)for(let i=0;i<5;i++){const z=57+i*2.6,y=.9+row*1.7,index=row*5+i+1,hatch=[amber,magenta][(i+row)%2],shell=podPaint,podInner=glowMat('pod-inner-'+index,'#ffc98a',.16),podLed=glowMat('tesana-pod-led-'+index,'#ad5a94',.4);
     // A hollow capsule: back, top, floor, sides and a fascia framing the hatch, so the bed shows through the glass.
     box('pod-back',[.12,1.5,2.3],[-16.64,y,z],shell);for(const s of [-1,1]){box('pod-roof',[2.6,.1,2.3],[-15.4,y+s*.7,z],shell);box('pod-side',[2.6,1.5,.1],[-15.4,y,z+s*1.1],shell);}
     ovalPanel([-14.15,y,z],2.3,1.5,.95,.575,podFacade);for(const s of [-1,1])box('pod-trim',[2.6,.08,.08],[-15.4,y+s*.72,z+1.11],podRib);
     // Split the old solid light slabs into framed, replaceable diffusers.
     // The existing per-berth light presets drive both strips and the ceiling source.
     for(const s of [-1,1]){
      box('pod-inner-light',[.025,.025,.96],[-16.507,y+.05+s*.408,z],podInner);
      const rail=z+s*.163;
      box('pod-ceiling-tray',[1.93,.044,.23],[-15.36,y+.607,rail],podVent);
      for(let cell=0;cell<4;cell++){
       const x=-16.065+cell*.47;
       box('pod-ceiling-inset',[.434,.014,.179],[x,y+.582,rail],podPaint);
       box('pod-ceiling-light',[.392,.012,.09],[x,y+.57,rail],podInner);
       for(const d of [-1,1])box('pod-ceiling-clip',[.018,.021,.162],[x+d*.147,y+.562,rail],podRib);
      }
     }
     for(const [name,profileData,material] of [['pod-housing',housing,liner],['pod-ring',outerStrip,hatch],['pod-liner-ring',innerStrip,hatch]]){
      const m=new B.Mesh(name,scene);profileData.applyToMesh(m);add(m,material,[-14.04,y,z]);
     }
     if(!low)for(let j=0;j<12;j++){
      const a=j*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
      const lug=cyl('berth-fastener',.015,.01,[-13.922,y+.627*s,z+1.002*c],podVent,true,6);
      lug.rotation.z=Math.PI/2;
     }
     const glass=add(B.MeshBuilder.CreateDisc('pod-glass',{radius:.5,tessellation:64,sideOrientation:B.Mesh.DOUBLESIDE},scene),podGlass,[-14.06,y,z],false);glass.rotation.y=Math.PI/2;glass.scaling.set(1.85,1.1,1);
     box('pod-mattress',[2.38,.24,2.08],[-15.39,y-.53,z],mattress);
     {
      // Molded wall and ceiling panels, repeating ribs, recessed neon and a vent follow the ZIP's pod layout.
      for(const side of [-1,1]){box('tesana-pod-wall',[1.9,.42,.025],[-15.4,y+.13,z+side*1.025],podLining);box('tesana-pod-led',[1.98,.025,.025],[-15.4,y+.52,z+side*.94],podLed);
       for(const x of [-16.42,-15.675,-14.925,-14.34]){const w=x<-16.2?.6:x>-14.5?.3:.62;box('tesana-pod-lining',[w,1.3,.012],[x,y,z+side*1.043],podLining);}   // a lining panel in every bay between the ribs
       box('tesana-pod-amber',[.34,.022,.014],[-16.2,y+.4,z+side*1.03],podAmber);box('tesana-pod-amber',[.022,.3,.014],[-14.32,y+.2,z+side*1.03],podAmber);}
      box('tesana-pod-lining',[.012,1.3,2.06],[-16.572,y,z],podLining);for(const x of [-16.42,-15.675,-14.925])box('tesana-pod-lining',[.6,.012,.2],[x,y+.642,z+.93],podLining);
      box('tesana-pod-led',[.03,.022,1.5],[-14.62,y+.615,z],podLed);   // the pink bar across the ceiling by the hatch
      {const fx=-15.675,fy=y+.622;box('tesana-pod-fan-frame',[.5,.016,.5],[fx,fy,z-.5],podVent);for(const d of [-.2,.2]){box('tesana-pod-fan-frame',[.5,.03,.03],[fx,fy-.012,z-.5+d],podRib);box('tesana-pod-fan-frame',[.03,.03,.5],[fx+d,fy-.012,z-.5],podRib);}
       for(let k=0;k<4;k++){const b=box('tesana-pod-fan-blade',[.19,.006,.07],[fx+Math.cos(k*Math.PI/2+.5)*.1,fy-.014,z-.5+Math.sin(k*Math.PI/2+.5)*.1],podRib);b.rotation.y=-(k*Math.PI/2+.5);}cyl('tesana-pod-fan-hub',.035,.02,[fx,fy-.016,z-.5],podVent,true,10);}
      for(const x of [-16.05,-15.3,-14.55]){box('tesana-pod-rib',[.055,.055,2.16],[x,y+.65,z],podRib);for(const side of [-1,1])box('tesana-pod-rib',[.055,1.34,.055],[x,y,z+side*1.07],podRib);}
      for(const x of [-16.05,-15.3,-14.55])box('tesana-pod-ceiling',[.58,.018,1.65],[x,y+.635,z],podRib);
      for(const s of [-1,1]){box('tesana-pod-vent',[.04,.18,.46],[-16.53,y+.26,z+s*.27],podVent);for(let k=0;k<4;k++)box('tesana-pod-vent-slot',[.015,.012,.4],[-16.505,y+.19+k*.045,z+s*.27],podRib);}
      // Quilted cover with a rolled edge. Work above the actual mattress top,
      // returning to it only at the binding. All beds share a material and batch.
      const cover=(name,x,z0,width,depth,pillow)=>{
       const vd=new B.VertexData(),p=[],uv=[],idx=[],colors=[];
       const cols=pillow?10:low?14:24,rows=pillow?12:low?18:30;
       const phase=index*2.4+z0;
       for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
        const u=k/cols,v=j/rows,a=2*u-1,b=2*v-1;
        const edge=Math.min(u,1-u,v,1-v),bound=Math.min(1,edge*20);
        const wave=Math.sin(9*u+5*v+phase),fold=Math.sin(13*v+3*u+phase);
        const plump=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.42);
        const tuck=Math.sin(u*Math.PI*4)**2*Math.sin(v*Math.PI*6)**2;
        const h=pillow ? .001+.138*plump+.008*wave*plump:
          .001+bound*(.047+.014*wave+.013*fold+.007*Math.sin(25*v+wave*3)+.015*tuck+.028*Math.exp(-((u-.095)**2)*525));
        const r=pillow ? .09:.014;
        p.push(x+width*a*(1-r*b**6)/2+.009*fold, y-.41+h, z0+depth*b*(1-r*a**6)/2+.012*wave);
        uv.push(u,v);
        const c=(pillow ? .85:1)*(.4+.6*bound)*(pillow?1:.8+.2*tuck);
        colors.push(c,c,c,1);
        if(j<rows&&k<cols){const q=j*(cols+1)+k;idx.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1);}
       }
       vd.positions=p;vd.indices=idx;vd.uvs=uv;vd.colors=colors;vd.normals=[];
       B.VertexData.ComputeNormals(p,idx,vd.normals);
       const mesh=new B.Mesh(name,scene);vd.applyToMesh(mesh);add(mesh,podFabric,[0,0,0]);
      };
      cover('tesana-pod-duvet',-15.12,z,1.57,1.86,false);
      for(const side of [-1,1])cover('tesana-pod-pillow',-16.235,z+side*.44,.57,.76,true);
     }
     // The pod's own music player face (after the owner's Tesana pod: an old-style amp display). It shows what THIS pod is playing.
     // The owner, 16 Nov 2026: the player and the light panel are on the RIGHT-hand wall (the occupant's right, facing the hatch), not the back wall. Their clicks are
     // found by picking the plane and reading where on its picture the pointer is (podPick), so the click regions move with the planes.
     const podTex=texture('tesana-pod-screen-'+index,768,384,g=>drawPodPlayer(g,index,null));podPlayers[index]=podTex;
     box('tesana-pod-screen-frame',[1.06,.56,.05],[-15.05,y+.14,z-.985],podVent);podTouch(plane('tesana-pod-screen',.98,.49,[-15.05,y+.14,z-.945],texMat('tesana-pod-screen-'+index,podTex,{glow:true}),Math.PI),index,'music');
     const lightTex=texture('tesana-pod-lights-'+index,320,180,g=>drawPodLights(g,index,root.VoidPodMusic?.lightingFor?.(index)||'rest',null));podLightFaces[index]=lightTex;
     box('tesana-pod-lights-frame',[.56,.32,.05],[-15.92,y+.14,z-.985],podVent);podTouch(plane('tesana-pod-lights',.5,.28,[-15.92,y+.14,z-.945],texMat('tesana-pod-lights-'+index,lightTex,{glow:true}),Math.PI),index,'lights');
     // The back wall, where they used to be: the lamp panel in a moulded frame between the two vents.
     for(const s of [-1,1]){box('tesana-pod-back-trim',[.02,.025,1.14],[-16.54,y+.05+s*.465,z],podVent);box('tesana-pod-back-trim',[.02,.955,.025],[-16.54,y+.05,z+s*.5575],podVent);}
     // Built-in vending unit on the side wall between two ribs (after the owner's Tesana pod). Browsed from the pod menu (VENDING).
     box('tesana-pod-vend-frame',[.72,.6,.06],[-15.675,y+.08,z+.985],podRib);box('tesana-pod-vend-tray',[.5,.07,.02],[-15.675,y-.19,z+.95],podVent);box('tesana-pod-vend-led',[.03,.03,.012],[-15.36,y+.3,z+.95],amber);
     box('tesana-pod-vend-bezel',[.68,.46,.01],[-15.675,y+.13,z+.959],podVent); podTouch(plane('tesana-pod-vend',.64,.42,[-15.675,y+.13,z+.952],podVendMat,0),index,'vend');
     // EXIT THE POD, lettered on the inside of the hatch glass (the owner, 15 Nov 2026): seen only from inside, a little see-through, brighter under the pointer. Clicking it gets up.
     {const sign=B.MeshBuilder.CreatePlane('tesana-pod-exit',{width:.72,height:.135},scene);add(sign,podExitMat,[-14.1,y+.4,z],false);sign.rotation.y=Math.PI/2;podTouch(sign,index,'exit');}
     // Extend through the curved casing into the flat fascia behind it.
     box('pod-id-bezel',[.285,.16,.36],[-14.0185,y+.562,z+.995],podVent);
     const idFace=B.MeshBuilder.CreatePlane('pod-no-'+row+i,{width:.335,height:.135},scene),uv=idFace.getVerticesData('uv');
     const slot=index-1;
     for(let j=0;j<uv.length;j+=2){
      uv[j]=(slot%2*256+3+uv[j]*250)/512;
      uv[j+1]=1-(Math.floor(slot/2)*102+3+(1-uv[j+1])*96)/512;
     }
     idFace.setVerticesData('uv',uv);
     add(idFace,berthNumbers,[-13.873,y+.562,z+.995]);idFace.rotation.y=-Math.PI/2;}
    if(!fitting('service-ladder',[6.8,0,75.3]))box('pod-ladder',[.1,3.2,.6],[-14,1.6,69],pipe);
    for(let z=56.8;z<69;z+=2.4)box('pods-ceiling-panel',[1,.04,1],[-11.2,4.03,z],glowMat('pod-panel','#7fe6ff',.9));
    // Set the whole piece down against the back wall, turned a quarter turn so the hatches face the hallway: old (x, z) -> (z - 62.2, 61.3 - x).
    for(const m of framed){const x=m.position.x,z=m.position.z;m.position.x=z-62.2;m.position.z=61.3-x;m.rotation.y+=Math.PI/2;}framed=null;
    // The moulded surround of each hatch and the room's tiled floor (interior rebuild, phase F): Blender-made, laid over the pods as they are. The new gasket,
    // glass, lights and numbers share the original hatch centres and interactions; the surround wears the pods' Tesana paint.
    kitAlias.kit_shell=podPaint;
    if(kitPiece('district:pod_facade_3m',[-5.2-1.28,.9-.83,75.45-.22],Math.PI,[],{merge:true})){for(let row=0;row<2;row++)for(let i=0;i<5;i++)if(row||i)kitPiece('district:pod_facade_3m',[-5.2+i*2.6-1.28,.9+row*1.7-.83,75.45-.22],Math.PI,[],{merge:true});
     const g=B.MeshBuilder.CreateGround('pods-floor',{width:33.6,height:7.4},scene),uv=g.getVerticesData('uv');for(let i=0;i<uv.length;i++)uv[i]*=i%2?3.7:16.8;g.setVerticesData('uv',uv);add(g,kitMat('kit_tile'),[0,.027,74.4]);}
    // The pod room itself (the owner, Nov 2026: upgrade the room): container walls either side of the doorway (not where the wardrobe mirror hangs), the hallway's half-hidden white ceiling lights,
    // a red lamp over the way out, and the hatch rings' colours lying on the wet floor.
    if(hallLined){for(const s of [-16.8,-7.4,3.4,7.4]){if(!kitAt('hall_wall_4m_a','+z',70.65,s,4,.2,0,[]))break;kitAt('hall_services_4m','+z',70.65,s,4,.18,3,[]);}
     for(const [x,f] of [[-10.4,1],[-5.2,-1],[0,1],[5.2,-1],[10.4,1]])serviceLamp(x,73.3,f,3.99,true);
     box('hall-door-lamp-body',[.5,.2,.1],[0,2.9,70.72],mat('hall-lamp-cage','#14171c',{rough:.5,metal:.8}));box('hall-door-lamp',[.38,.12,.06],[0,2.9,70.77],mat('hall-lamp-red','#4a0c08',{glow:'#ff1438',rough:.4}));
     for(let i=0;i<5;i++){const c=['#ffb347','#ff5bd0'][i%2];lightPool(c,2.4,2.2,[-5.2+i*2.6,.034,74.7],.42);}}
    box('pod-terminal',[.4,1.2,.4],[-15.6,.6,71.4],frame);box('pod-terminal-screen',[.3,.4,.05],[-15.6,1.1,71.62],cyan);

    // Meeting room: glass wall to the hallway, table, chairs, screen.
    // Share the vestibule artwork without its illuminated finish. This door
    // is painted steel. Only the separate pink lintel emits light.
    const privateFace=side=>{
     const name='meeting-'+side;
     if(!mats[name]){
      const leaf=mat(name,'#b9c1c8',{metal:.27,rough:.69});
      leaf.albedoTexture=doorFace(side,true);
     }
     return mats[name];
    };
    let meetingDoor;
    const privateParts=[];
    if(!state.story?.flags?.meetingOpen){const md=box('meeting-door',[.25,3.1,4],[3,1.55,62.5],mat('door-inner','#1d2026',{rough:.35,metal:.9}),false);md.name='meeting-door';meetingDoor=md;   /* the vestibule doors' style (the owner, Nov 2026): the same leaf faces, handles and a pink lintel bar; all children of the door, so they go when it opens */
     for(const side of [-1,1])for(const lz of [-1,1]){const right=side<0?lz<0:lz>0;doorKid(md,B.MeshBuilder.CreatePlane('door-face',{width:2,height:3.1},scene),privateFace(right?'right':'left'),[side*.13,0,lz],side<0?Math.PI/2:-Math.PI/2);doorKid(md,B.MeshBuilder.CreateBox('door-handle',{width:.07,height:.42,depth:.09},scene),handleM,[side*.165,-.1,lz*.2]);}
     doorKid(md,B.MeshBuilder.CreateBox('door-lintel-bar',{width:.05,height:.07,depth:2.6},scene),glowMat('door-lintel-pink','#ff3fa6',1.15),[-.2,1.16,0]);}
    // Always leave the moving door, collision and access flags with the existing room.
    fitting('briefing-jamb',[2.73,0,62.5]);
    fitting('briefing-wall',[14.71,0,62.5]);
    if(fitting('briefing-light',[9,0,62.5])){
     for(const x of [7.81,9,10.19])privateParts.push(box('task-diffuser',[1.09,.01,.39],[x,3.022,62.5],glowMat('brief-warm','#ffe6c1',1.5),false));
     if(!low)lightPool('#f4d195',5.8,4.8,[9,.038,62.5],.18);
    }
    if(!fitting('briefing-table',[9,0,62.5])){
     box('meeting-table',[4,.12,2.4],[9,.8,62.5],mat('bar-top','#2b1d18',{rough:.35,metal:.2}));for(const [dx,dz] of [[-1.4,-1.6],[0,-1.6],[1.4,-1.6],[-1.4,1.6],[0,1.6],[1.4,1.6]])box('meeting-chair',[.6,.9,.6],[9+dx,.45,62.5+dz],frame);
    }
    // Avoid drawing the entire table behind the opaque closed door. Never
    // change interior collision, occupancy, or the visibility of the door itself.
    for(const key of ['briefing-table','briefing-light','briefing-wall'])privateParts.push(...(aisleParts.get(key)||[]));
    const [mx,mz]=toWorld(9,62.5);
    let roomVisible=true;
    // An invitation can arrive after the room is built. Never close on a player inside.
    // Load a single vertex-coloured liner when the meeting is first called.
    let liningStarted=false;
    function briefingSight(){
     if(area!=='interior'||!scene.onBeforeActiveMeshesEvaluationObservable)return;
     const mounted=new Map();
     let eye=null;
     const begin=scene.onBeforeActiveMeshesEvaluationObservable.add(()=>{
      eye=null;
      const cam=scene.activeCamera,p=cam?.globalPosition;
      if(!p||cam.rigParent||cam.isRigCamera||cam.minZ>.4||scene.clipPlane||scene.forceWireframe||
         !parent.getWorldMatrix().isIdentity()||!districtRoot.isEnabled())return;
      if(p.x>mx-5&&p.x<mx+5&&p.y>.4&&p.y<3.55&&Math.abs(p.z-mz)<5.5)eye=p;
     });
     const end=scene.onAfterActiveMeshesEvaluationObservable.add(()=>{eye=null;});
     function mount(mesh){
      if(disposed||mesh.isDisposed()||mounted.has(mesh)||!mesh.getTotalVertices()||
         !(mesh.parent===parent||mesh.isDescendantOf(districtRoot)))return;
      const original=mesh.isInFrustum,own=Object.hasOwn(mesh,'isInFrustum');
      const check=function(planes){
       if(eye&&planes===scene.frustumPlanes&&!this.hasInstances&&!this.hasThinInstances&&!this.infiniteDistance){
        const b=this.getBoundingInfo().boundingBox;
        if(behindBriefingWall(eye,b.minimumWorld,b.maximumWorld,this.skeleton||this.morphTargetManager?1.65:0))return false;
       }
       return original.call(this,planes);
      };
      mesh.isInFrustum=check;
      const drop=mesh.onDisposeObservable.addOnce(()=>mounted.delete(mesh));
      mounted.set(mesh,()=>{
       mesh.onDisposeObservable.remove(drop);
       if(mesh.isInFrustum!==check)return;
       if(own)mesh.isInFrustum=original;else delete mesh.isInFrustum;
      });
     }
     for(const mesh of scene.meshes)mount(mesh);
     const add=scene.onNewMeshAddedObservable.add(mount);
     owned.push({dispose(){
      scene.onBeforeActiveMeshesEvaluationObservable.remove(begin);
      scene.onAfterActiveMeshesEvaluationObservable.remove(end);
      scene.onNewMeshAddedObservable.remove(add);
      for(const undo of mounted.values())undo();
      mounted.clear();
     }});
    }
    function prepareBriefing(){
     if(liningStarted||!root.VoidAssets?.loadContainer)return;
     liningStarted=true;
     root.VoidAssets.loadContainer({src:'assets/models/district/brief-liner.glb'},scene,null,'ncz:brief-liner').then(cont=>{
      if(disposed||districtRoot.isDisposed()){cont.dispose();return;}
      const receiver=mat('brief-acoustic','#f7f7f4',{rough:.72,metal:.1});
      const surfaces=cont.meshes.filter(m=>m.getTotalVertices()>0);
      if(!surfaces.length){cont.dispose();return;}
      for(const m of surfaces){
       m.material=receiver;m.isPickable=false;m.useVertexColors=true;m.hasVertexAlpha=false;
      }
      cont.addAllToScene();
      for(const m of cont.meshes)if(!m.parent)m.parent=districtRoot;
      owned.push(cont);
      for(const [x,z,color,strength] of [[6.7,62.5,'#ffdfbb',47],[12.85,62.5,'#97baff',42],[9.2,57.55,'#c5d8eb',36],[9.2,67.45,'#c5d8eb',36]]){
       const l=new B.PointLight('brief-liner',v(x,3.1,z),scene);
       l.parent=districtRoot;l.renderPriority=2;l.intensity=strength*(low ? .69 : 1);l.range=6.4;
       l.diffuse=B.Color3.FromHexString(color);l.includedOnlyMeshes=surfaces;lights.push(l);
      }
      for(const m of surfaces)m._resyncLightSources?.();
     }).catch(e=>console.warn('[briefing] original panels retained',e));
    }
    let doorTravel=0,doorStop=null;
    function meetingAccess(wl,open,dt){
     if(!meetingDoor)return;
     // Slide into the overhead pocket. Move the collision only once the
     // opening is tall enough, and retain the original stop for re-entry.
     const step=Math.max(0,dt)*2.6;
     const next=open?Math.min(1,doorTravel+step):Math.max(0,doorTravel-step);
     if(next===doorTravel)return;
     doorTravel=next;
     const rise=3.25*next*next*(3-2*next);
     meetingDoor.position.y=1.55+rise;
     meetingDoor.setEnabled(next<1);
     if(rise>=2.35&&!doorStop){
      const index=wl.solids.findIndex(s=>s.id==='meeting-door');
      if(index>=0)doorStop=wl.solids.splice(index,1)[0];
     }else if(rise<2.35&&doorStop){
      wl.solids.push(doorStop);doorStop=null;
     }
    }
    function briefingCast(eye,dt){
     const wl=typeof walkingLocation==='undefined'?null:walkingLocation;
     if(wl?.area!=='interior'||!eye)return;
     const invited=briefingInvited(state);
     if(!invited&&!admitted)return;
     const p=typeof walker!=='undefined'&&walker||eye;
     const [x,z]=toWorld(p.x,p.z);
     if(!admitted){
      admitted=true;briefingSight();prepareBriefing();briefingLights();
      const hint=wl.interactions.find(i=>i.id==='district-meeting');
      if(hint)hint.hidden=true;
     }
     // The shop's south wall now occludes the counter before the private
     // door lifts. Keep both hosts in place until the leaf has closed.
     const near=briefingApproach(x,z,inMeeting);
     const busy=etiquette.phase&&etiquette.phase!=='watch'&&etiquette.phase!=='remark';
     const present=near&&(invited||inMeeting)&&!busy;
     meetingAccess(wl,present,dt);
     if(busy||(!present&&doorTravel>0)||(!inMeeting&&!present))return;
     const moved=inMeeting!==present;
     inMeeting=present;
     for(const id of ['admin','iris']){
      const [px,pz]=briefSeats[id];
      const a=staffActors[id];if(!a)continue;
      const h=a.holder;
      if(moved){
       if(present&&id==='iris'&&irisVisit?.away)a.play('idle');
       const at=present?[px,pz]:a.home;h.position.set(at[0],0,at[1]);h.rotation.y=present?-Math.PI/2:Math.PI;
       const prompt=wl.interactions.find(i=>i.id===(id==='iris'?'district-iris':'admin'));
       if(prompt){const pos=toWorld(...(present?at:[a.home[0],46.2]));prompt.position[0]=pos[0];prompt.position[2]=pos[1];}
       if(low&&!present){
        for(const l of lights)if(l.name.startsWith('ncz-shop-staff-'+id+'-'))l.intensity=0;
       }else staffLight(id,h);
      }
      if(present){
       const aim=Math.atan2(x-px,z-pz);
       if(Math.hypot(x-px,z-pz)>.65)h.rotation.y+=Math.atan2(Math.sin(aim-h.rotation.y),Math.cos(aim-h.rotation.y))*(1-Math.exp(-6*dt));
      }
     }
    }
    function updateBriefing(dt){
     const eye=scene.activeCamera?.globalPosition;
     briefingCast(eye,dt);
     const show=inMeeting||!meetingDoor||!meetingDoor.isEnabled()||!eye||state.story?.flags?.meetingOpen||
      (Math.abs(eye.x-mx)<6.15&&Math.abs(eye.z-mz)<6.65);
     if(show===roomVisible)return;
     roomVisible=show;
     for(const mesh of privateParts)mesh.setEnabled(show);
    }
    // Holo map wall (reference: a pink-framed map of routes and contacts). Abstract star systems, not real places.
    const mapTex=texture('meeting-map',768,384,(g,W,H)=>{
     g.fillStyle='#08131b';g.fillRect(0,0,W,H);
     g.fillStyle='#164050';for(let x=20;x<W;x+=18)for(let y=65;y<340;y+=18)g.fillRect(x,y,2,2);
     const hubs=[[88,214],[218,105],[285,256],[436,153],[545,263],[673,124]];
     const trace=(a,b,c,w)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.min(Math.abs(dx),Math.abs(dy));
      g.beginPath();g.moveTo(...a);g.lineTo(b[0]-Math.sign(dx)*d,b[1]-Math.sign(dy)*d);
      g.lineTo(...b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
     };
     // Keep both samples per endpoint so later District decoration stays deterministic.
     for(let j=0;j<70;j++){
      const h=hubs[j%6],b=[Math.max(23,Math.min(745,h[0]+Math.round(rand()*14-7)*13)),Math.max(66,Math.min(329,h[1]+Math.round(rand()*10-5)*13))];
      trace(h,b,'#20606a',1.6);g.fillStyle='#588991';g.fillRect(b[0]-2,b[1]-2,5,5);
     }
     for(const [a,b] of [[0,2],[1,3],[2,3],[3,5],[4,5],[0,1],[2,4]])trace(hubs[a],hubs[b],'#63d7dc',3);
     for(const [j,[x,y]] of hubs.entries()){
      g.fillStyle='#10242c';g.strokeStyle='#ff6297';g.lineWidth=3;
      g.beginPath();g.arc(x,y,14,0,Math.PI*2);g.fill();g.stroke();
      g.font='bold 15px monospace';g.fillStyle='#f8ebda';g.fillText('0'+(j+1),x-9,y+5);
     }
     g.fillStyle='#276272';g.fillRect(19,45,730,2);g.fillRect(19,343,730,2);
     g.font='bold 23px monospace';g.fillStyle='#ffa0b0';g.fillText('TESSALY / SECURE LINK',20,33);
     g.fillStyle='#9fded9';g.font='bold 16px monospace';g.fillText('ENCRYPTION: ACTIVE',20,369);
     for(let j=0;j<16;j++)g.fillRect(585+j*10,18,6,14);
    });
    plane('meeting-screen',5,2.5,[14.8,2.3,62.5],texMat('meeting-map',mapTex,{glow:true}),Math.PI/2);
    for(const [size,p] of [[[.06,.1,5.3],[14.76,3.6,62.5]],[[.06,.1,5.3],[14.76,1,62.5]],[[.06,2.7,.1],[14.76,2.3,59.85]],[[.06,2.7,.1],[14.76,2.3,65.15]]])box('meeting-map-frame',size,p,magenta);
    const rackTex=texture('server-rack',128,256,(g,W,H)=>{g.fillStyle='#0a0c10';g.fillRect(0,0,W,H);for(let y=8;y<H-8;y+=14){g.fillStyle='#15181e';g.fillRect(6,y,W-12,11);for(let k=0;k<6;k++){g.fillStyle=['#38e8ff','#6cff9e','#ff3b3b','#ffb347'][(y+k*5)%4];if(rand()<.6)g.fillRect(12+k*8,y+4,3,3);}g.fillStyle='#2a2f38';g.fillRect(W-40,y+3,28,5);}}),rackFront=texMat('server-rack',rackTex,{glow:true});
    for(const x of [5,6,12,13]){box('server-rack',[.9,2.4,.8],[x,1.2,56.6],frame);plane('server-rack-front',.84,2.3,[x,1.2,57.01],rackFront,Math.PI,true);box('server-rack',[.9,2.4,.8],[x,1.2,68.4],frame);plane('server-rack-front',.84,2.3,[x,1.2,67.99],rackFront,0,true);}

    // ---- Upgrades from the owner's District reference pictures (2026-10-17) ----
    // VR / arcade: red and cyan ceiling tubes, headsets on the players, a row of glowing monitors.
    // Hallway: pipes and a duct overhead, cables at the walls, the neon reflected in the wet floor, bins.
    if(!hallLined)for(const [x,r,y,m] of [[-1.9,.15,3.72,pipe],[-1.5,.08,3.82,rust],[1.75,.2,3.68,pipe],[2.2,.07,3.85,pipe]]){const c=cyl('hall-pipe',r,50,[x,y,53],m);c.rotation.x=Math.PI/2;}
    if(!hallLined)box('hall-duct',[.9,.34,50],[0,3.86,53],metal);for(const x of hallLined?[]:[-2.82,2.82]){const c=cyl('hall-cable',.03,50,[x,.05,53],frame,true,6);c.rotation.x=Math.PI/2;}
    const streak=c=>{const m=glowMat('reflection-'+c,c,.4);m.alpha=.3;return m;};
    if(!hallLined)for(let z=28;z<78;z+=4)for(const [x,c] of [[-2.25,z%8?'#38e8ff':'#ff3fb4'],[2.25,z%8?'#ff3fb4':'#38e8ff']])box('neon-reflection',[.32,.004,3.2],[x,.034,z+2],streak(c));
    // Coloured accents like the reference: each red door lamp lies on the wet floor in front of its doorway, and the wall modules' amber strips leave a faint warm streak.
    if(hallLined){for(const [x,z] of [[-1.5,34],[-1.5,49.5],[-1.5,62],[1.5,33],[1.5,47],[1.5,62.5]]){lightPool('#ff1438',2.4,3.6,[x,.034,z],.42);wallGlow('#ff1438',2.6,1.6,[Math.sign(x)*2.36,2.5,z],Math.sign(x)*Math.PI/2,.34);}   // one small pool and a little spill per door lamp: the owner found the hallway had far too many coloured lights
     lightPool('#ff1438',3,2.2,[0,.034,69.2],.36);

     for(const [x,z] of [[-1.9,40.5],[1.9,39.5],[-1.9,55.5],[1.9,54],[1.9,67]]){lightPool('#ff9412',1.6,2.4,[x,.035,z],.26);}}
    for(const [x,z] of [[2.55,44.2],[-2.55,53.5]])instance('bin',[x,0,z],x>0?-Math.PI/2:Math.PI/2);
    // Stairs at the hallway end rise into the ceiling.
    // The stairs to the smoking terrace: at the east end of the Sleeping Pods room since 2026-11-12 (they used to stand at the end of the hallway), climbing toward the east wall.
    if(!fitting('terrace-flight',[13,0,74.4])){
     for(let i=0;i<8;i++)box('stair-step',[.5,.2,2.4],[13.2+i*.45,.1+i*.45,74.4],pipe);for(const dz of [-1.25,1.25])box('stair-rail',[4.2,.08,.08],[14.9,2.6,74.4+dz],amber);
    }

    // ---- The retro arcade (west room) ---------------------------------------------------------------------------------------------------------------
    // A 1980s arcade kept alive inside the District: patterned carpet, tube lights, posters, and rows of cabinets with CRT screens running their attract loops.
    // district-arcade.js runs each of the five registered games. Keep their own art and attract loops.
    if(arcadeWalls.length)mergeFittings(new Map([[lining,arcadeWalls]]),mesh=>arcadeReceivers.push(mesh));
    const arcade=(()=>{
     const GAMES={'blackout-protocol':['BLACKOUT PROTOCOL','#ff3b3b','#f4f4f4','play'],'hotel-headshots':['HOTEL HEADSHOTS','#cb6c97','#c7a06d','shooter'],'metashift':['METASHIFT','#6cff9e','#ffe066','racer'],'corporate-zombies':['CORPORATE ZOMBIES','#ff3b3b','#ff8a2a','shooter'],'underground-overdrive':['UNDERGROUND//OVERDRIVE','#ff3fb4','#35d8ff','fighter']};   // the attract loops below also include puzzle, brawler and maze, ready for more cabinets
     /* The owner, 15 Nov 2026: a working cabinet shows its OWN game on its screen and its poster: pictures taken from the game's real opening (attract) screen (void-runner/art/arcade), four frames a game, stepped through. Until a picture has loaded, and for the cabinets not switched on, the drawn loops below are used. */
     const ART=new Set(['metashift','hotel-headshots','blackout-protocol','corporate-zombies','underground-overdrive']),ARCADE_ART='void-runner/art/arcade/',artImg={};if(typeof Image!=='undefined')for(const k of ART){const im=new Image();im.src=ARCADE_ART+k+'-attract.jpg';artImg[k]=im;}
     const carpet=texture('arcade-carpet',256,256,(g,W,H)=>{g.fillStyle='#150a24';g.fillRect(0,0,W,H);const cols=['#ff3fb4','#38e8ff','#ffe066','#6cff9e','#9b7bff'];for(let i=0;i<70;i++){const x=rand()*W,y=rand()*H,c=cols[i%cols.length],k=i%3;g.strokeStyle=c;g.fillStyle=c;g.lineWidth=2;g.globalAlpha=.75;
       if(k===0){g.beginPath();g.moveTo(x,y);g.lineTo(x+9,y+14);g.lineTo(x-9,y+14);g.closePath();g.stroke();}else if(k===1){g.beginPath();for(let q=0;q<4;q++)g.lineTo(x+q*6,y+(q%2?6:0));g.stroke();}else g.fillRect(x,y,4,4);}g.globalAlpha=1;});
     const carpetMat=mat('arcade-carpet','#b2aab7',{rough:.96,metal:0});carpet.uScale=3;carpet.vScale=3.6;carpet.wrapU=carpet.wrapV=B.Texture.WRAP_ADDRESSMODE;carpetMat.albedoTexture=carpet;
     const floor=add(B.MeshBuilder.CreateGround('arcade-carpet',{width:7.3,height:8.8},scene),carpetMat,[-6.75,.035,62],false);
     const yellow=glowMat('arcade-yellow','#ffe066',1),body=mat('arcade-cab','#15161c',{rough:.5,metal:.3}),trim=mat('arcade-trim','#2a2c36',{rough:.35,metal:.7});
     for(const [x,z,w,d,m] of [[-6.75,57.74,7,.06,magenta],[-6.75,66.26,7,.06,cyan],[-10.26,62,.06,8.4,yellow]])box('arcade-tube',[w,.07,d],[x,3.3,z],m);
     box('arcade-ceiling-light',[1.3,.05,1.3],[-6.6,4.02,59.9],magenta);box('arcade-ceiling-light',[1.3,.05,1.3],[-6.6,4.02,64.1],cyan);
     // Posters for the games, on the wall beside the doorway.
     const prints=new Set();
     const print=(id,t)=>{
      const m=mat(id,'#ffffff',{rough:.64,metal:.03});m.albedoTexture=t;prints.add(m);return m;
     };
     const poster=(key,p,ry)=>{const [name,a,b2]=GAMES[key],big=ART.has(key),S=big?2:1,t=texture('arcade-poster-'+key,128*S,192*S,(g,W0,H0)=>{const W=128,H=192;g.save();g.scale(S,S);const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,a);gr.addColorStop(1,'#07060c');g.fillStyle=gr;g.fillRect(0,0,W,H);g.strokeStyle=b2;g.lineWidth=4;g.strokeRect(5,5,W-10,H-10);g.fillStyle=b2;for(let i=0;i<7;i++)g.fillRect(14+i*15,40+((i*37)%60),9,9);g.fillStyle='#fff';g.font='900 17px Arial,Helvetica,sans-serif';g.textAlign='center';name.split(' ').forEach((w,i)=>g.fillText(w,W/2,128+i*20));g.font='700 9px Arial,sans-serif';g.fillStyle=b2;g.fillText(big?'NOW PLAYING':'COMING SOON',W/2,178);g.restore();});if(big&&typeof Image!=='undefined'){const im=new Image();im.onload=()=>{try{const g=t.getContext(),W=256,H=384;g.fillStyle='#05050a';g.fillRect(0,0,W,H);g.drawImage(im,8,10,W-16,(W-16)*.8);const fade=g.createLinearGradient(0,170,0,215);fade.addColorStop(0,'rgba(5,5,10,0)');fade.addColorStop(1,'#05050a');g.fillStyle=fade;g.fillRect(8,170,W-16,46);g.strokeStyle=b2;g.lineWidth=5;g.strokeRect(5,5,W-10,H-10);g.fillStyle='#fff';g.textAlign='center';const words=name.split(/ |\/\//).filter(Boolean);let size=34;g.font='900 '+size+'px Arial,Helvetica,sans-serif';while(Math.max(...words.map(w=>g.measureText(w).width))>W-30){size--;g.font='900 '+size+'px Arial,Helvetica,sans-serif';}g.shadowColor=a;g.shadowBlur=12;words.forEach((w,i)=>g.fillText(w,W/2,262+i*(size+4)));g.shadowBlur=0;g.font='700 16px Arial,sans-serif';g.fillStyle=b2;g.fillText('NOW PLAYING',W/2,362);t.update();}catch{}};im.src=ARCADE_ART+key+'-poster.jpg';}plane('arcade-poster',1,1.5,p,print('arcade-poster-'+key,t),ry);};
     // Posters only for the games that can really be played (the owner, 16 Nov 2026). The two for games not built yet came down, and a campaign screen hangs in each of their places (district-rooms.js CAMPAIGN):
     // to put one back when its game exists, add poster('laser-moth',[-4.4,2,57.74],Math.PI) or poster('turbo-kelp',[-6,2,66.26],0) and take that screen out of CAMPAIGN.screens.
     for(const [key,p,ry] of [['metashift',[-8.6,2,57.74],Math.PI],['hotel-headshots',[-3.24,2,59],Math.PI/2],['blackout-protocol',[-6,2,57.74],Math.PI],['corporate-zombies',[-4.4,2,66.26],0],['underground-overdrive',[-3.24,2,65.5],Math.PI/2]])if(ARCADE.find(c=>c.game===key)?.playable)poster(key,p,ry);
     // Screens: one small picture per game, redrawn a few times a second while someone is near, with chunky pixels like a CRT.
     const screens={},marquees={};
     const attract={
      play(g,W,H,t){g.fillStyle='#050208';g.fillRect(0,0,W,H);g.fillStyle='#ff3b3b';g.font='900 15px Arial,sans-serif';g.textAlign='center';g.fillText('BLACKOUT',W/2,34);g.fillText('PROTOCOL',W/2,52);for(let i=0;i<9;i++){g.fillStyle=i%2?'#ff3b3b':'#f4f4f4';g.fillRect(((t*30+i*19)%(W+12))-12,68+(i%3)*9,8,3);}if((t*2|0)%2){g.fillStyle='#f4f4f4';g.font='700 10px monospace';g.fillText('PRESS E TO PLAY',W/2,112);}},
      shooter(g,W,H,t,a,b){g.fillStyle='#02030a';g.fillRect(0,0,W,H);g.fillStyle='#fff';for(let i=0;i<26;i++)g.fillRect((i*47)%W,((i*31)+t*40*(1+i%3))%H,1,2);g.fillStyle=a;for(let i=0;i<8;i++)g.fillRect(14+i*17+Math.sin(t*2)*8,18+(i%2)*12,10,6);g.fillStyle=b;const x=W/2+Math.sin(t*1.3)*40;g.beginPath();g.moveTo(x,96);g.lineTo(x+8,110);g.lineTo(x-8,110);g.fill();g.fillRect(x-1,96-((t*90)%70),2,7);},
      racer(g,W,H,t,a,b){g.fillStyle='#1a0b2e';g.fillRect(0,0,W,H/2);g.fillStyle=b;g.beginPath();g.arc(W/2,H/2,26,Math.PI,0);g.fill();g.fillStyle='#10141c';g.fillRect(0,H/2,W,H/2);g.fillStyle='#2b2f3a';g.beginPath();g.moveTo(W/2-4,H/2);g.lineTo(W/2+4,H/2);g.lineTo(W*.95,H);g.lineTo(W*.05,H);g.fill();g.fillStyle=a;for(let i=0;i<6;i++){const k=((i/6+t*.9)%1),y=H/2+k*k*H/2;g.fillRect(W/2-1-k*3,y,2+k*6,3+k*8);}g.fillStyle=a;g.fillRect(W/2-11+Math.sin(t*2)*22,H-24,22,10);},
      fighter(g,W,H,t,a,b){g.fillStyle='#120812';g.fillRect(0,0,W,H);g.fillStyle='#2a1a2a';g.fillRect(0,H-22,W,22);const j=Math.abs(Math.sin(t*3))*8;g.fillStyle=a;g.fillRect(34+Math.sin(t*2)*8,H-22-44-j,16,44);g.fillRect(50+Math.sin(t*2)*8,H-22-34-j,(t*3|0)%2?16:6,6);g.fillStyle=b;g.fillRect(W-50-Math.sin(t*2)*8,H-22-44,16,44);g.fillStyle='#fff';g.fillRect(8,8,58,6);g.fillRect(W-66,8,58,6);g.fillStyle=a;g.fillRect(8,8,40+Math.sin(t)*14,6);g.fillStyle=b;g.fillRect(W-66,8,34,6);},
      platform(g,W,H,t,a,b){g.fillStyle='#061426';g.fillRect(0,0,W,H);g.fillStyle=a;for(let i=0;i<7;i++)g.fillRect(((i*34-t*30)%(W+40)+W+40)%(W+40)-30,H-18-(i%3)*22,30,8);g.fillStyle=b;g.fillRect(40,H-34-Math.abs(Math.sin(t*4))*30,10,12);g.fillStyle='#ffe066';for(let i=0;i<4;i++)g.fillRect(((i*52-t*30)%(W+20)+W+20)%(W+20)-8,36+(i%2)*18,5,5);},
      puzzle(g,W,H,t,a,b){g.fillStyle='#0a0714';g.fillRect(0,0,W,H);const cols=[a,b,'#ffe066','#ff5bd0'];for(let y=0;y<6;y++)for(let x=0;x<8;x++){const s=(x*7+y*13+((t|0)*(x+y)%5))%6;if(y>2||s<2){g.fillStyle=cols[(x*3+y*5+(t*.5|0))%4];g.fillRect(24+x*14,30+y*14,12,12);}}g.fillStyle='#fff';g.fillRect(24+((t*2|0)%8)*14,10+((t*8)%18),12,12);},
      brawler(g,W,H,t,a,b){g.fillStyle='#0d0a16';g.fillRect(0,0,W,H);g.fillStyle='#1c1830';for(let i=0;i<7;i++)g.fillRect(((i*36-t*12)%(W+40)+W+40)%(W+40)-30,30+(i%3)*10,26,70);g.fillStyle='#2a2636';g.fillRect(0,H-24,W,24);g.fillStyle=a;g.fillRect(50,H-24-36,13,36);g.fillRect(63,H-24-26,(t*4|0)%2?12:4,5);g.fillStyle=b;for(let i=0;i<2;i++)g.fillRect(((W-(t*26+i*70)%(W+20))),H-24-34,13,34);},
      maze(g,W,H,t,a,b){g.fillStyle='#04040c';g.fillRect(0,0,W,H);g.strokeStyle=b;g.lineWidth=2;for(let y=0;y<5;y++)for(let x=0;x<7;x++)if((x*5+y*3)%4)g.strokeRect(12+x*20,12+y*20,14,14);g.fillStyle='#fff';for(let i=0;i<14;i++)g.fillRect(9+i*10,H-12,2,2);g.fillStyle=a;const k=(t*.5)%1;g.beginPath();g.arc(10+k*(W-20),H-11,5,.3*Math.abs(Math.sin(t*8)),6.28-.3*Math.abs(Math.sin(t*8)));g.lineTo(10+k*(W-20),H-11);g.fill();}};
     const playableGames=new Set((root.VoidNeoChinatown?.arcade||api.arcade).filter(c=>c.playable).map(c=>c.game));   /* a switched-on cabinet invites play; only the placeholders say COMING SOON */
     const drawScreen=(key,t)=>{const [name,a,b2,kind]=GAMES[key],tex=screens[key],g=tex.getContext(),big=ART.has(key),S=big?2:1,W=160,H=128,im=artImg[key],shot=im&&im.complete&&im.naturalWidth>0;g.save();g.scale(S,S);if(shot){if(key==='hotel-headshots'&&im.naturalHeight===960){const frame=Math.floor(t*2)%16;g.fillStyle='#000';g.fillRect(0,0,W,H);g.drawImage(im,(frame%4)*320,Math.floor(frame/4)*240,320,240,0,4,W,120);}else g.drawImage(im,(Math.floor(t/2.5)%4)*320,0,320,256,0,0,W,H);if((t*1.5|0)%3!==0){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,H-22,W,16);g.fillStyle='#fff';g.font='700 10px monospace';g.textAlign='center';g.fillText('PRESS E TO PLAY',W/2,H-10);}}else{attract[kind](g,W,H,t,a,b2);if(kind!=='play'&&(t*1.5|0)%3!==0){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,H/2-11,W,22);g.fillStyle='#fff';g.font='700 11px monospace';g.textAlign='center';g.fillText(playableGames.has(key)?'PRESS E TO PLAY':'COMING SOON',W/2,H/2+4);}}g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);g.restore();tex.update();};
     const screenMats={},marqueeMats={},sideMats={};
     for(const key of Object.keys(GAMES)){const [name,a,b2]=GAMES[key];screens[key]=new B.DynamicTexture('ncz-arcade-screen-'+key,{width:ART.has(key)?320:160,height:ART.has(key)?256:128},scene,false,B.Texture.NEAREST_SAMPLINGMODE);textures.push(screens[key]);drawScreen(key,0);screenMats[key]=texMat('arcade-screen-'+key,screens[key],{glow:true});
      marqueeMats[key]=texMat('arcade-marquee-'+key,texture('arcade-marquee-'+key,256,72,(g,W,H)=>{const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,a);gr.addColorStop(1,b2);g.fillStyle=gr;g.fillRect(0,0,W,H);g.fillStyle='rgba(0,0,0,.72)';g.fillRect(6,6,W-12,H-12);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';let size=30;g.font='900 '+size+'px Arial,Helvetica,sans-serif';while(g.measureText(name).width>W-28){size--;g.font='900 '+size+'px Arial,Helvetica,sans-serif';}g.shadowColor=a;g.shadowBlur=10;g.fillText(name,W/2,H/2+1);}),{glow:true});
      // Only the lit faces of the CRT and header receive the display gain.
      screenMats[key].emissiveTexture.level=1.62;
      marqueeMats[key].emissiveTexture.level=1.28;
      sideMats[key]=glowMat('arcade-side-'+key,a,.8);}
     // Hotel Headshots: show the actual guests blocking foam hits; no exterior flower artwork.
     const hotelWood=print('hotel-cabinet-walnut',texture('hotel-cabinet-walnut',128,512,(g,W,H)=>{g.fillStyle='#39251f';g.fillRect(0,0,W,H);for(let i=0;i<90;i++){g.strokeStyle=i%3?'#69433255':'#b78b6040';g.lineWidth=i%4+1;g.beginPath();for(let y=0;y<=H;y+=8)g.lineTo((i*19)%W+Math.sin(y*.025+i)*2,y);g.stroke();}}));
     const hotelBrass=mat('hotel-cabinet-aged-brass','#a17b46',{rough:.5,metal:.7});
     const hotelAction=kind=>{const t=new B.Texture('void-runner/art/arcade/hotel-headshots-cabinet-'+kind+'.jpg',scene);textures.push(t);t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;return print('hotel-cabinet-npc-action-'+kind,t);},hotelFront=hotelAction('front'),hotelSide=hotelAction('side');
     const hotelPlaque=print('hotel-cabinet-check-in-plaque',texture('hotel-cabinet-check-in-plaque',512,96,(g,W,H)=>{g.fillStyle='#211b1c';g.fillRect(0,0,W,H);g.strokeStyle='#b18a54';g.lineWidth=5;g.strokeRect(4,4,W-8,H-8);g.textAlign='center';g.fillStyle='#efdbc0';g.font='bold 30px Georgia';g.fillText('THE GRAND LIABILITY',W/2,39);g.fillStyle='#d79bad';g.font='bold 18px monospace';g.fillText('FIVE FLOORS · NO REFUNDS',W/2,72);}));
     // Preserve the games, marquee glass, controls and accepted prop overrides.
     kitAlias.kit_cab=body;
     // A single fitted shell per machine. Keep the earlier kit for recovery.
     const shells=new Set(),hardware=arcadeReceivers,cabs=root.VoidNeoChinatown?.arcade||api.arcade;
     hardware.push(floor);
     for(const c of cabs){
      const n=sharedFitting('cabinet',c.x,c.z,hardware);
      if(n){n.rotation.y=c.ry;shells.add(c);}
      else kitAt('arcade_cabinet_1m','+x',c.x-.45,c.z-.4,.8,1.05);
      if(!c.playable)kitPiece('district:arcade_stool_1m',[c.x+1.25,0,c.z+.2],0,[],{merge:true});
     }
     kitAt('arcade_change_1m','+z',57.7,-8.6,.7,.45);
     // One cabinet, built facing -z at the origin and then turned and set in its place.
     const redBall=mat('stick-ball','#9f2733',{rough:.32,metal:.13});
     for(const c of cabs){framed=[];const key=c.game,fitted=shells.has(c);
      if(!fitted){
      box('arcade-cab-base',[.72,1.02,.8],[0,.51,.05],body);box('arcade-cab-hood',[.72,.78,.52],[0,1.41,.19],body);box('arcade-cab-top',[.74,.26,.36],[0,1.93,.02],trim);
      }
      plane('arcade-cab-marquee',.68,.2,[0,1.93,-.165],marqueeMats[key],0);if(!fitted)box('arcade-cab-bezel',[.66,.56,.04],[0,1.38,-.06],trim);
      const scr=plane('arcade-cab-screen',.56,.45,[0,1.38,-.085],screenMats[key],0);scr.rotation.x=fitted?.12:-.12;
      if(!fitted){const panel=box('arcade-cab-panel',[.72,.07,.36],[0,1.03,-.42],key==='hotel-headshots'?hotelWood:trim,false);panel.rotation.x=.22;}
      if(key==='corporate-zombies'){   /* The owner, 15 Nov 2026: a light-gun game has light guns, not a stick: two pistols (red, blue) standing in holsters on the panel, each on its cable */
       for(const [sx,gm,col] of [[-1,red,'#b3202a'],[1,cyan,'#1f5fb8']]){const shell=mat('arcade-gun-'+(sx<0?'red':'blue'),col,{rough:.42,metal:.1}),x=sx*.2;box('arcade-cab-holster',[.085,.03,.14],[x,1.085,-.44],trim,false);const slide=box('arcade-cab-gun',[.046,.062,.25],[x,1.2,-.4],shell,false);slide.rotation.x=-.32;const grip=box('arcade-cab-gun-grip',[.04,.13,.052],[x,1.125,-.5],shell,false);grip.rotation.x=.28;const guard=box('arcade-cab-gun-guard',[.014,.045,.07],[x,1.15,-.43],trim,false);guard.rotation.x=-.32;const tip=box('arcade-cab-gun-muzzle',[.034,.04,.03],[x,1.243,-.275],gm,false);tip.rotation.x=-.32;const sight=box('arcade-cab-gun-sight',[.012,.018,.03],[x,1.262,-.33],trim,false);sight.rotation.x=-.32;const cable=box('arcade-cab-gun-cable',[.012,.012,.2],[x,1.04,-.5],body,false);cable.rotation.x=1.1;}}
      else{
       cyl('arcade-cab-boot',.049,.014,[-.16,1.071,-.42],body).rotation.x=.22;
       cyl('arcade-cab-stick',.012,.098,[-.16,1.115,-.42],trim,true,8);
       add(B.MeshBuilder.CreateSphere('arcade-cab-ball',{diameter:.066,segments:5},scene),redBall,[-.16,1.168,-.42]);
       for(const dx of [.06,.16,.26]){
        cyl('arcade-key-socket',.036,.017,[dx,1.071,-.43],body).rotation.x=.22;
        cyl('arcade-cab-button',.027,.012,[dx,1.084,-.428],sideMats[key]).rotation.x=.22;
       }
      }
      for(const sx of [-1,1]){box('arcade-cab-side',[.015,1.3,.06],[sx*.368,1.05,-.3],key==='hotel-headshots'?hotelWood:sideMats[key]);box('arcade-cab-side',[.015,.05,.5],[sx*.368,1.72,0],key==='hotel-headshots'?hotelWood:sideMats[key]);}box('arcade-cab-coin',[.2,.26,.02],[0,key==='hotel-headshots'?.16:.5,-.36],trim);box('arcade-cab-coin-slot',[.03,.07,.02],[0,key==='hotel-headshots'?.18:.55,-.375],c.playable?red:yellow);
      if(key==='hotel-headshots'){
       box('hotel-cabinet-art-backing',[.65,.65,.12],[0,.65,-.405],hotelWood);
       plane('hotel-cabinet-front-action',.57,.57,[0,.65,-.467],hotelFront);
       for(const x of [-.305,.305])box('hotel-cabinet-walnut-frame',[.04,.65,.035],[x,.65,-.477],hotelWood);
       for(const y of [.345,.955])box('hotel-cabinet-walnut-frame',[.65,.04,.035],[0,y,-.477],hotelWood);
       plane('hotel-cabinet-hotel-plaque',.57,.107,[0,.278,-.48],hotelPlaque);
       for(const sx of [-1,1]){plane('hotel-cabinet-side-action',.58,.8,[sx*.382,.57,.04],hotelSide,sx*Math.PI/2);for(const z of [-.27,.35])box('hotel-cabinet-side-frame',[.03,.88,.035],[sx*.385,.57,z],hotelWood);for(const y of [.15,.99])box('hotel-cabinet-side-frame',[.03,.035,.65],[sx*.385,y,.04],hotelWood);box('hotel-cabinet-brass-bezel',[.025,.61,.024],[sx*.326,1.38,-.09],hotelBrass);}
       for(const y of [1.085,1.675])box('hotel-cabinet-brass-bezel',[.675,.022,.024],[0,y,-.09],hotelBrass);
      }
      const cs=Math.cos(c.ry),sn=Math.sin(c.ry);for(const m of framed){const x=m.position.x,z=m.position.z;m.position.x=c.x+x*cs+z*sn;m.position.z=c.z-x*sn+z*cs;m.rotation.y+=c.ry;}framed=null;}
     // Share the practicals with printed panels. Emitting glass and
     // marquees stay outside this list. Batch the repeated control parts.
     const trimParts=new Map();
     const finishes=new Set([...prints,body,trim,redBall,hotelBrass]);
     for(const m of finishes){
      const parts=staticMeshes.get(m);
      if(parts?.length){trimParts.set(m,parts);staticMeshes.delete(m);}
     }
     for(const part of dynamic)if(finishes.has(part.material))hardware.push(part);
     mergeFittings(trimParts,part=>hardware.push(part));
     let clock=0,last=-1;
     return {tick(time){const cam=scene.activeCamera?.globalPosition;if(!cam)return;const [lx,lz]=toWorld(cam.x,cam.z);if(lx>4||lx<-12||lz<50||lz>74)return;   // only while someone is in or near the arcade
       const step=Math.floor(time*(low?4:8));if(step===last)return;last=step;const keys=Object.keys(GAMES);drawScreen(keys[step%keys.length],time);if(!low)drawScreen(keys[(step+2)%keys.length],time);}};})();
    // ---- Smoking terrace (open roof) --------------------------------------
    add(B.MeshBuilder.CreateGround('terrace-floor',{width:20,height:20},scene),asphalt,[38,.02,68]);
    for(const [x,z,w,d] of [[38,58,20,.1],[38,78,20,.1],[28,68,.1,20],[48,68,.1,20]]){box('terrace-rail',[w||.1,.08,d||.1],[x,1.05,z],amber);for(let t=0;t<=1;t+=.1)box('rail-post',[.08,1.05,.08],[x+(w>1?(t-.5)*w:0),.52,z+(d>1?(t-.5)*d:0)],frame);}
    box('terrace-hatch',[2.4,2.6,2],[30,1.3,70.5],frame);box('terrace-vent',[2,1.6,2],[45,.8,61],pipe);box('terrace-vent-fan',[1.6,.05,1.6],[45,1.62,61],frame);
    for(const z of [64,72]){box('terrace-bench',[.7,.45,3],[46.6,.22,z],rust);}
    cyl('ash-bin',.3,.9,[44.5,.45,75.5],pipe,true,10);characterModel('crew-smoke1',target,[44,0,73],true);characterModel('crew-smoke2',target,[40,0,60.6],true);
    for(let i=0;i<5;i++)box('string-light',[.12,.12,.12],[31+i*3.5,2.6-Math.sin(i/4*Math.PI)*.3,77.6],amber);
    billboard(9,[38,22,92],0);neon('terrace-neon',['新天地','NEW HORIZON'],['#ff5bd0','#7ff0ff'],6,3,[58,14,70],Math.PI/2);

    // Coloured light pools for the interior and street.
    const lights=[];const point=(p,c,i,r)=>{const l=new B.PointLight('ncz-light',v(...p),scene);l.diffuse=B.Color3.FromHexString(c);l.intensity=i;l.range=r;l.parent=target;lights.push(l);};
    if(!low){point([0,3.2,40],'#bcd6ff',30,14);point([0,3.2,58],'#bcd6ff',28,14);point([0,3.3,73.6],'#ffd2ea',20,12);point([-10,3,36],'#38e8ff',.9,14);point([10,3.2,35.5],'#ffb98a',14,12);point([10,3.3,45.4],'#d6e2ff',22,11);point([0,3,23],'#9be8ff',.6,8);point([13,3,33],'#ff8a5c',.9,10);point([14,3,51],'#38e8ff',.8,8);point([38,4,68],'#ffb347',.6,14);}   /* the first six reach the materials (ambient and sun take two of the eight): hallway, hallway, pod room (new; the old west-room lamp it replaces lit nothing), VR, bar, shop */   // the hallway's two lamps: cold white, on the centre line, like the ceiling panels that seem to cast them. They come straight after the vestibule lamp because a material takes only the scene's first 8 lights (ambient, sun and six of these): at the end of the list they lit nothing. The two that now fall off the end, the bar's and the shop's second accent lamps, were the weakest. A PBR lamp falls off with the square of the distance, hence the large numbers; the short range keeps them out of the rooms.
    // Reuse one short-range ceiling source. Hook it into the interior disposal
    // list and restrict it to the merged capsule meshes after batching.
    if(!low){
     podLamp=new B.PointLight('ncz-berth',v(-5.2,1.38,76.7),scene);
     podLamp.renderPriority=1;podLamp.range=1.6;podLamp.parent=target;lights.push(podLamp);
    }
    // Match the overhead grilles. Limit the spill to their receivers so a
    // service light cannot displace a local light on a player or adjacent wall.
    if(aisleParts.has('terrace-flight'))serviceLamp(12.9,74.4,-1,3.99,true);
    if(!low)for(const [name,x,z,power] of [['terrace-flight',12.9,74.4,28],['service-ladder',5.2,73.3,12],['wardrobe-case',-10.4,73.3,12]]){
     const receivers=aisleParts.get(name);
     if(!receivers?.length)continue;
     const lamp=new B.PointLight('ncz-service-'+name,v(x,3.76,z),scene);
     lamp.includedOnlyMeshes=receivers;lamp.diffuse=B.Color3.FromHexString('#c9deff');
     lamp.range=4.8;lamp.intensity=power;lamp.renderPriority=1;lamp.parent=target;lights.push(lamp);
    }
    // Existing tubes at x=8 and 12. Only illuminate the nearby kiosks.
    // Keep the room light order stable. One local fill per chilled case
    // approximates the four shelf strips without illuminating nearby walls.
    lightCase=({i,x,z,receivers})=>{
     if(!receivers.length)return;
     const lamp=new B.PointLight('ncz-case-'+i,v(x+1.06,1.53,z-.15),scene);
     lamp.includedOnlyMeshes=receivers;lamp.diffuse=B.Color3.FromHexString('#e5f6ff');
     lamp.range=2.25;lamp.intensity=6.4;lamp.renderPriority=1;lamp.parent=districtRoot;lights.push(lamp);
     for(const part of receivers)part._resyncLightSources?.();
    };
    pendingCases.forEach(lightCase);
    // The spill is confined to the fittings. Keep the room and actors on their original light lists.
    for(const [key,meshes,x,y,z,hue,range,power] of [
     ['dock',rackParts,-5.8,2.41,29.04,'#c9e5ff',2.6,6.2],
     ['menu',deskParts,-6.14,1.65,36,'#b8edff',2.3,3.4],
     ['north',studio,-12.7,3.35,32.5,'#82ddeb',5.7,27],
     ['south',studio,-12.7,3.35,39.5,'#f696c2',5.7,27]
    ]){
     if(!meshes.length)continue;
     const lamp=new B.PointLight('ncz-studio-'+key,v(x,y,z),scene);
     lamp.includedOnlyMeshes=meshes;lamp.diffuse=B.Color3.FromHexString(hue);
     lamp.intensity=power;lamp.range=range;lamp.renderPriority=1;lamp.parent=districtRoot;lights.push(lamp);
     for(const mesh of meshes)mesh._resyncLightSources?.();
    }
    for(const [z,tint] of [[59.9,'#ffcecf'],[64.1,'#b6e6ff']]){
     const lamp=new B.PointLight('ncz-cabinets-'+z,v(-6.6,3.88,z),scene);
     lamp.includedOnlyMeshes=arcadeReceivers;lamp.diffuse=B.Color3.FromHexString(tint);
     lamp.range=7.6;lamp.intensity=low?46:69;lamp.renderPriority=1;lamp.parent=districtRoot;lights.push(lamp);
    }
    for(const mesh of arcadeReceivers)mesh._resyncLightSources?.();

    // Pink shades have a warm white underside. Their existing colored pools
    // stay on the floor. The two caged bulbs pick up the bottle shoulders.
    if(lounge.length)for(const [x,z,color,power,range] of [
     [10,37.6,'#ffe3d9',41,5.2],
     ...(low?[]:[[6.6,37.6,'#ffbba4',17,4.4],[13.4,37.6,'#ffbba4',17,4.4],
                [8.3,40.7,'#ffce93',8,3.1],[11.7,40.7,'#ffce93',8,3.1]])
    ]){
     const lamp=new B.PointLight('ncz-lounge-'+x,v(x,z===37.6?2.98:3.07,z),scene);
     lamp.includedOnlyMeshes=lounge;lamp.diffuse=B.Color3.FromHexString(color);
     lamp.intensity=power;lamp.range=range;lamp.renderPriority=x===10?3:2;
     lamp.parent=districtRoot;lights.push(lamp);
     if(x===10||z===40.7)actorLamps.push(lamp);
    }
    for(const part of lounge)part._resyncLightSources?.();
    if(bartender)bindBartender(bartender);
    for(const [z,group] of banquettes){
     if(!group.length)continue;
     const lamp=new B.PointLight('ncz-booth-'+z,v(14.5,2.58,z+1),scene);
     lamp.includedOnlyMeshes=group;lamp.diffuse=B.Color3.FromHexString('#ffbf9a');
     lamp.range=3.4;lamp.intensity=15;lamp.renderPriority=1;
     lamp.parent=districtRoot;lights.push(lamp);
     for(const part of group)part._resyncLightSources?.();
    }
    if(!low)for(const [i,group] of terminalGroups.entries()){
     if(!group.length)continue;
     const lamp=new B.PointLight('ncz-terminal-'+i,v(i?13:7,3.44,45.4),scene);
     lamp.includedOnlyMeshes=group;lamp.diffuse=B.Color3.FromHexString('#f6e6ce');
     lamp.range=5.4;lamp.intensity=36;lamp.renderPriority=1;lamp.parent=target;lights.push(lamp);
     for(const part of group)part._resyncLightSources?.();
    }
    let litBriefing=false;
    function briefingLights(){
    if(litBriefing)return;
    litBriefing=true;
    for(const [name,x,y,z,tint,power,range,pieces] of [
     ['table',9,2.96,62.5,'#ffe6c1',35,5.1,['briefing-table','briefing-light']],
     ['screen',13.4,2.32,62.5,'#74bcff',36,6.5,['briefing-wall','briefing-table']],
     ['entry',1.25,3.05,62.5,'#afcde9',14,4.5,['briefing-jamb']]
    ]){
     const receivers=pieces.flatMap(piece=>aisleParts.get(piece)||[]);
     if(name==='entry'&&meetingDoor)receivers.push(...meetingDoor.getChildMeshes().filter(m=>m.name==='door-face'));
     if(!receivers.length)continue;
     const lamp=new B.PointLight('ncz-brief-'+name,v(x,y,z),scene);
     lamp.includedOnlyMeshes=receivers;lamp.diffuse=B.Color3.FromHexString(tint);
     lamp.range=range;lamp.intensity=power*(low ? .5 : 1);lamp.renderPriority=1;lamp.parent=districtRoot;lights.push(lamp);
    }
    for(const mesh of privateParts)mesh._resyncLightSources?.();
    }
    if(!low)briefingLights();
    // No fog of its own indoors: a denser, darker fog was tried (Nov 2026) and the owner found it everywhere and the VR area too dark, so the interior keeps the scene's light haze.
    // ---- Arcade, VR play area and bar after the owner's references (Nov 2026). The rooms, cabinets, booths, counters, people and every interaction stay; this adds each room's own light and dressing.
    // These three keep coloured light (his references do): the hallway standard gives the quality, the room's reference its colour. Drawn light only: no real lamps are added.
    if(hallLined){const steel=mat('room-fitting','#15171c',{rough:.45,metal:.85}),pinkT=glowMat('room-tube-pink','#ff3fb4',1.2),cyanT=glowMat('room-tube-cyan','#35d8ff',1.2);
     // ARCADE: a pink tube in a battered fitting, each cabinet's glow on the carpet, a neon triangle, a hanging monitor showing static, cables, a lava lamp on a corner table
     {box('arcade-fitting',[.34,.07,2.5],[-6.6,3.66,62],steel);const t=cyl('arcade-pink-tube',.04,2.3,[-6.6,3.58,62],pinkT,true,8);t.rotation.x=Math.PI/2;for(const dz of [-1,1])box('arcade-fitting-rod',[.02,.4,.02],[-6.6,3.88,62+dz],steel);
      if(!low){lightShaft('#ff3fb4',-6.6,62,3.5,2.4,true);lightPool('#ff3fb4',6,7,[-6.6,.046,62],.34);(root.VoidNeoChinatown?.arcade||api.arcade).forEach((c,k)=>lightPool(k%2?'#35d8ff':'#ff3fb4',2,1.7,[c.x+1.15,.047,c.z],.5));}
      const tri=(x,y,z,sz)=>{for(const [dx,dy,rz] of [[0,sz*.43,0],[-sz*.25,0,-Math.PI/3],[sz*.25,0,Math.PI/3]]){const b=box('arcade-neon-triangle',[sz,.035,.035],[x+dx,y+dy,z],pinkT);b.rotation.z=rz;}if(!low)wallGlow('#ff3fb4',2.4,2.2,[x,y+.1,z+.03],Math.PI,.4);};tri(-5.2,2.3,66.2,.9);
      box('arcade-crt',[.62,.5,.52],[-9.75,3.1,57.95],steel);box('arcade-crt-arm',[.08,.5,.08],[-9.75,3.6,57.95],steel);const noise=texture('arcade-static',64,48,(g,W,H)=>{let q=7;const r=()=>(q=(q*1103515245+12345)&0x7fffffff)/0x7fffffff;for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const v=Math.floor(60+r()*180);g.fillStyle='rgb('+v+','+v+','+(v+10)+')';g.fillRect(x,y,2,2);}});plane('arcade-crt-screen',.5,.38,[-9.43,3.1,57.95],texMat('arcade-static',noise,{glow:true}),-Math.PI/2);
      for(const [z,y,tilt] of [[59.2,3.82,.02],[61.5,3.9,-.03],[63.4,3.8,.03],[65.3,3.88,-.02]]){const c=cyl('arcade-cable',.022,7.2,[-6.75,y,z],frame,true,6);c.rotation.z=Math.PI/2+tilt;}
      cyl('arcade-side-table',.3,.86,[-3.62,.43,65.95],steel,true,12);cyl('arcade-lava-base',.07,.08,[-3.62,.9,65.95],steel,true,10);cyl('arcade-lava-lamp',.05,.3,[-3.62,1.09,65.95],glowMat('arcade-lava','#ff5a8a',1.1),true,10);if(!low)lightPool('#ff5a8a',1.2,1.2,[-3.62,.875,65.95],.5);}
     // The bar's own light and dressing are built with the bar (district-rooms.js).
    }
    /* The house rule on scanning (district-people.js ETIQUETTE): someone walks in with the WarFlying app ACTIVE; Admin or Iris comes out from the counter, tells them
       it is rude and to deactivate it, and goes back. Once per visit; it re-arms when the app is switched off. Nothing else about Admin or Iris changes. */
    const irisVisit=staffActors.iris&&root.VoidDistrictLife?.shopVisit(staffActors.iris);
    const etiquette=(()=>{
     const E=root.VoidDistrictPeople?.ETIQUETTE;if(!E)return {tick(){}};
     let phase='watch',seen=0,armed=true,who=null,actor=null,route=[],at=0,talk=0,spoken=false;
     const active=()=>{try{return root.VoidWarFlyingScanner?.installed===true;}catch{return false;}};
     const playerLocal=()=>{try{if(typeof walker==='undefined'||!walker)return null;const [lx,lz]=toWorld(walker.x,walker.z);return [lx,lz];}catch{return null;}};
     const face=(h,dx,dz)=>{if(Math.hypot(dx,dz)>.001)h.rotation.y=Math.atan2(dx,dz);};
     const step=(h,to,dt)=>{const dx=to[0]-h.position.x,dz=to[1]-h.position.z,d=Math.hypot(dx,dz),s=E.speed*dt;face(h,dx,dz);if(d<=s){h.position.x=to[0];h.position.z=to[1];return true;}h.position.x+=dx/d*s;h.position.z+=dz/d*s;return false;};
     return {get phase(){return phase;},get who(){return who;},tick(dt){
      const p=playerLocal(),on=active();if(!on&&phase==='watch'){armed=true;seen=0;}
      if(phase==='watch'){if(!armed||!on||!p||typeof mode==='undefined'||mode!=='walking')return;seen+=dt;if(seen<E.noticeAfter)return;
       who=E.who(!!staffActors.admin?.ready,!!staffActors.iris?.ready&&!irisVisit?.away,rand());if(!who)return;actor=staffActors[who];armed=false;
       if(inMeeting){phase='remark';talk=0;spoken=false;actor.play('talk');return;}
       route=E.path(actor.home,p);at=0;phase='go';actor.play('walk');return;}
      if(!actor)return;const h=actor.holder;
      if(phase==='go'){const last=at>=route.length-1;if(last&&p){const dx=p[0]-h.position.x,dz=p[1]-h.position.z,d=Math.hypot(dx,dz);if(d<=E.stopAt){face(h,dx,dz);phase='talk';talk=0;spoken=false;actor.play('talk');return;}route[route.length-1]=[p[0]-dx/d*(E.stopAt-.2),p[1]-dz/d*(E.stopAt-.2)];}   /* the last leg follows the player if they move */
       if(step(h,route[at],dt)&&at<route.length-1)at++;return;}
      if(phase==='talk'||phase==='remark'){talk+=dt;if(p)face(h,p[0]-h.position.x,p[1]-h.position.z);if(!spoken){spoken=true;try{announce(E.lines[who]);}catch{}try{const sp=E.spoken?.[who];if(sp)root.VoidAudio?.speak?.(sp[0],sp[1],false,false,true,undefined,h);}catch{}}
       if(talk>=E.talkFor||(!on&&talk>1.5)||(phase==='remark'&&!inMeeting)){
        if(phase==='remark'){if(!inMeeting)h.rotation.y=Math.PI;actor.play('idle');phase='watch';seen=0;actor=null;return;}
        const end=actor.home[0]<10?4.9:15.1;route=[[2.2,45.4],[end,45.4],[end,actor.home[1]],actor.home.slice()];at=0;phase='back';actor.play('walk');}return;}
      if(phase==='back'){if(step(h,route[at],dt)){at++;if(at>=route.length){h.rotation.y=Math.PI;actor.play('idle');phase='watch';seen=0;actor=null;}}}
     }};})();
    finishLounge=()=>{
     // Only for the opaque south liner. The shop and pods sit on its far
     // side. Oblique views through the hall opening keep their full frustum.
     if(!low&&area==='interior'&&parent.getWorldMatrix().isIdentity()){
      const liner=lounge.find(m=>m.material.name==='ncz-lounge-plate');
      const observers=scene.onBeforeActiveMeshesEvaluationObservable;
      const after=scene.onAfterActiveMeshesEvaluationObservable;
      if(liner&&observers&&after){
       const [left,wall]=toWorld(16.65,41.775),right=toWorld(3.35,0)[0];
       const restored=[];
       let eye=null;
       const before=observers.add(()=>{
        eye=null;
        const camera=scene.activeCamera,p=camera?.globalPosition;
        if(!p||!parent.getWorldMatrix().isIdentity()||camera.rigParent||camera.isRigCamera||camera.minZ>.4||!liner.isEnabled()||!liner.isVisible||
           liner.visibility!==1||liner.material?.alpha!==1||!liner.isReady()||
           !(camera.layerMask&liner.layerMask)||scene.clipPlane||scene.forceWireframe)return;
        if(p.x>left&&p.x<right&&p.y>.25&&p.y<3.9&&p.z>wall+1&&p.z<wall+13)eye=p;
       });
       const done=after.add(()=>{eye=null;});
       for(const mesh of scene.meshes){
        if(mesh===liner||mesh.isPickable||mesh.skeleton||mesh.morphTargetManager||
           mesh.hasThinInstances||mesh.hasInstances||!mesh.getTotalVertices()||
           !(mesh.parent===parent||mesh.isDescendantOf(districtRoot)))continue;
        mesh.computeWorldMatrix(true);
        const box=mesh.getBoundingInfo().boundingBox;
        if(box.maximumWorld.z>=wall-.25)continue;
        const original=mesh.isInFrustum,own=Object.hasOwn(mesh,'isInFrustum');
        mesh.isInFrustum=function(planes){
         if(!eye||planes!==scene.frustumPlanes||this.hasThinInstances||this.hasInstances)return original.call(this,planes);
         const {minimumWorld:lo,maximumWorld:hi}=this.getBoundingInfo().boundingBox;
         if(hi.z<wall-.25&&lo.y>.055&&hi.y<4){
          // A convex rectangle covers the full box only when the nearest
          // cross-section on both horizontal edges is behind the panel.
          const t=(eye.z-wall)/(eye.z-hi.z);
          if(eye.x+(lo.x-eye.x)*t>left&&eye.x+(hi.x-eye.x)*t<right)return false;
         }
         return original.call(this,planes);
        };
        restored.push(()=>{if(own)mesh.isInFrustum=original;else delete mesh.isInFrustum;});
       }
       owned.push({dispose(){observers.remove(before);after.remove(done);for(const restore of restored)restore();}});
      }
     }
    };
    return {lights,terminal,vrTick:dt=>{updateBriefing(dt);vrTick(dt);rooms.tick(dt);irisVisit?.tick(dt,inMeeting||etiquette.phase!=='watch'&&etiquette.who==='iris');},podScreen,arcade,etiquette};})();
    if(!wantInterior){seed=SEAMS[1];target=districtRoot;}else if(area==='all'&&seed!==SEAMS[1])console.warn('[NeoChinatown] random state after the interior changed; update SEAMS');

    // ---- Street detail: taxi zones, streaming districts, club, weather ----
    const {clubCtl,streamDistricts,weather,city,pointers,litSpots=[]}=!wantStreet?{clubCtl:null,streamDistricts(){},weather:null,city:{live:new Map(),loads:0,unloads:0},pointers:null}:(function buildStreetDetail(){
    const {clubShutter,onFace,faceRot,signSpots,wallScreens=[],bbox,A,S,puddle}=sc;
    // (The sky cabs' painted landing zones stood here until the quarters, 2026-11-16. The road taxis' kerbside stops are painted by ncz-gates.js; the loop below makes nothing.)
    {const t=texture('taxi-zone',256,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='rgba(242,179,61,.85)';g.lineWidth=8;g.setLineDash([22,14]);g.strokeRect(10,10,W-20,H-20);g.setLineDash([]);g.fillStyle='rgba(242,179,61,.8)';g.font='bold 64px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('TAXI',W/2,H/2);});t.hasAlpha=true;
     const m=texMat('taxi-zone',t);m.useAlphaFromDiffuseTexture=true;m.emissiveColor=new B.Color3(.35,.25,.08);
     for(const z of []){const g=add(B.MeshBuilder.CreateGround('taxi-zone',{width:5,height:7},scene),m,[z.position[0],.03,z.position[1]],false);g.rotation.y=z.heading||0;}}
    // ---- Future districts: placeholders that stream (city expansion, 2026-10-27) ----
    // Each district's own detail is built when the camera comes within 90 m and disposed beyond 140 m. The streets, walls
    // and surrounding buildings are always there. A placeholder holds no game state, so loading it again changes nothing.
    const city={live:new Map(),loads:0,unloads:0};
    function placeholder(d){if(d.id==='milked'&&MK.create)return MK.create({B,scene,parent,quality,assets:root.VoidAssets});const node=new B.TransformNode('district-'+d.id,scene),own=[];node.parent=parent;
     const [x0,x1,z0,z1]=d.rect,cx=(x0+x1)/2,cz=(z0+z1)/2,face=d.id==='corporate'?[x0+.4,cz,-Math.PI/2]:d.id==='milked'?[x1-.4,cz,Math.PI/2]:[cx,z0+.4,Math.PI];
     const t=new B.DynamicTexture('ncz-district-sign-'+d.id,{width:1024,height:256},scene,true),g=t.getContext();g.fillStyle='#07090c';g.fillRect(0,0,1024,256);g.strokeStyle='#5ff2ff';g.lineWidth=6;g.strokeRect(8,8,1008,240);g.textAlign='center';g.textBaseline='middle';
     g.fillStyle='#e8f4f6';g.font='bold 78px Consolas,monospace';g.fillText(d.lines[0],512,100);g.fillStyle='#f2b33d';g.font='bold 44px Consolas,monospace';g.fillText(d.lines[1],512,186);t.update();
     const m=new B.StandardMaterial('ncz-district-sign-'+d.id,scene);m.diffuseColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;own.push(t,m);
     const sign=B.MeshBuilder.CreatePlane('district-sign',{width:14,height:3.5},scene);sign.material=m;sign.parent=node;sign.position.set(face[0],7,face[1]);sign.rotation.y=face[2];sign.isPickable=false;
     const frameM=new B.StandardMaterial('ncz-district-frame-'+d.id,scene);frameM.diffuseColor=new B.Color3(.08,.09,.1);own.push(frameM);
     const back=B.MeshBuilder.CreateBox('district-sign-back',{width:14.6,height:4.1,depth:.3},scene);back.material=frameM;back.parent=node;back.position.set(face[0]+Math.sin(face[2])*.2,7,face[1]+Math.cos(face[2])*.2);back.rotation.y=face[2];back.isPickable=false;
     // Bollard lights round the plaza edge (flat-topped, low), so the placeholder reads at night.
     const lamp=new B.StandardMaterial('ncz-district-lamp-'+d.id,scene);lamp.emissiveColor=B.Color3.FromHexString('#5ff2ff');lamp.disableLighting=true;own.push(lamp);
     for(const [px,pz] of [[x0+1,z0+1],[x1-1,z0+1],[x0+1,z1-1],[x1-1,z1-1]]){const b=B.MeshBuilder.CreateBox('district-bollard',{width:.3,height:.5,depth:.3},scene);b.material=lamp;b.parent=node;b.position.set(px,.25,pz);b.isPickable=false;}
     return {dispose(){node.dispose(false,true);for(const x of own)x.dispose();}};}
    // Old Town points the way down Main Street to Milked, which is past the South Gate now (16 Nov 2026): two blade signs, the MILKED logo, an arrow and the words SOUTH GATE (milked-build.js pointers).
    const pointers0=(!QK||QK==='oldtown')&&MK.pointers?MK.pointers({B,scene,parent,quality,spots:[[69.7,4.5,-68],[69.7,4.5,-118.3]]}):null;
    const homes=(QK==='outskirts'||QK==='far-south')&&root.VoidContainers&&root.VoidContainers.build?root.VoidContainers.build({B,scene,parent,quality,mode:QK==='far-south'?'far-south':null}):null;
    const pointers={dispose(){pointers0?.dispose();homes?.dispose();}};
    const rectDistance=([x0,x1,z0,z1],x,z)=>Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1));
    function streamDistricts(cam){if(!cam)return;for(const d of districts){if(d.retired||QK&&!QT.inQuarter(QK,d.center[0],d.center[1]))continue;const near=rectDistance(d.rect,cam.x,cam.z)*(root.VoidZoom?root.VoidZoom.now():1),live=city.live.get(d.id);   /* zoomed in, a far building is built as if near (zoom-detail.js) */
     if(!live&&near<90){city.live.set(d.id,placeholder(d));city.loads++;}else if(live&&near>140){live.dispose();city.live.delete(d.id);city.unloads++;}}}
    root.VoidNeoChinatown&&(root.VoidNeoChinatown.city=city);
    let weather=null;const litSpots=[];   // where the city's own light pools fall (ncz-street-glow.js puts its lights in the dark stretches between them)
    // The club itself streams in when the player comes near and out again when they leave (ncz-nightclub.js).
    const clubCtl=club&&root.VoidAssets&&(!QK||QK==='oldtown')?club.create({B,scene,parent,quality,assets:root.VoidAssets,getSolids:()=>typeof walkingLocation!=='undefined'?walkingLocation?.solids:null,onChange:open=>{if(clubShutter)clubShutter.setEnabled(!open);}}):null;
    root.VoidNeoChinatown&&(root.VoidNeoChinatown.nightclub=clubCtl);
    // ---- Street detail: neon light spill, blade signs, wall lamps, cables, graffiti, the District's front, rain ----
    {const saved=target;target=parent;
     // Light pools: an additive glow on the wall and the wet ground near each light, instead of many real lights
     // (the scene already has more lights than its shaders use).
     const washMats={};function washMat(c,k){const key=c+k;if(washMats[key])return washMats[key];const t=texture('wash-'+c,128,128,(g,W,H)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);const r=g.createRadialGradient(W/2,H/2,1,W/2,H/2,W/2);r.addColorStop(0,c);r.addColorStop(.35,c+'88');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,W,H);});
      const m=new B.StandardMaterial('ncz-wash',scene);m.diffuseColor=B.Color3.Black();m.specularColor=B.Color3.Black();m.emissiveTexture=t;m.disableLighting=true;m.alphaMode=B.Engine.ALPHA_ADD;m.alpha=k;m.disableDepthWrite=true;owned.push(m);washMats[key]=m;return m;}
     const wallWash=(c,f,s,y,w,h,k)=>{const q=onFace(f,s,y,.09),fp=BA?BA.facePart(q[0],q[2],w/2):{x:q[0],z:q[2],half:w/2};if(!fp)return null;const p=add(B.MeshBuilder.CreatePlane('wall-wash',{width:fp.half*2,height:h},scene),washMat(c,k),[fp.x,y,fp.z]);p.rotation.y=faceRot(f.nx,f.nz);return p;};   // only the part on wall: none spills into an alley mouth's air (20 Nov 2026)
     const floorWash=(c,x,z,w,d,y,k)=>{
       litSpots.push([x,z]);
       if(spill && (y>=.1||k>.4)){
         const rgb=B.Color3.FromHexString(c);
         spill.sources.push([x,z,Math.max(5.3,w*1.5,d*1.5),rgb.r,rgb.g,rgb.b,Math.min(172,k*410)]);
       }
       return add(B.MeshBuilder.CreateGround('floor-wash',{width:w,height:d},scene),washMat(c,k),[x,y,z]);
     };
     // Shop-sign spill: each storefront neon lights its patch of wall and the sidewalk under it.
     // (20 Nov 2026) each wall screen's picture lights a little patch of the pavement under it
     for(const m of wallScreens){const g=[m.at[0]+(-m.e.n[0])*1.1,m.at[2]+(-m.e.n[1])*1.1];floorWash('#7fa8c8',g[0],g[1],m.e.n[0]?2.4:3,m.e.n[0]?3:2.4,.2,.16);}
     for(const {c,f} of signSpots){wallWash(c,f,0,5.2,5,6.5,.4);const g=onFace(f,0,0,1.6);floorWash(c,g[0],g[2],f.tx?4:2.8,f.tx?2.8:4,.2,.3);}
     // The street faces (outward normal into the street) of the avenue and the main street, with the gaps where streets join.
     const fronts=[[{x:2,z:-20.12,tx:1,tz:0,len:150,nx:0,nz:1},[[51,71]]],[{x:2,z:-4.88,tx:1,tz:0,len:150,nx:0,nz:-1},[]],[{x:50.88,z:-124,tx:0,tz:1,len:104,nx:1,nz:0},[[-121,-116]]],[{x:71.12,z:-124,tx:0,tz:1,len:104,nx:-1,nz:0},[[-61.6,-55.5]]],
      // Far South (after the others, so their sequence of random numbers is as it was)
      [{x:50.88,z:-218,tx:0,tz:1,len:88,nx:1,nz:0},[]],[{x:71.12,z:-218,tx:0,tz:1,len:88,nx:-1,nz:0},[[MK.LANE[2],MK.LANE[3]],[MK.ALLEY[2],MK.ALLEY[3]]]]];
     // (20 Nov 2026) a back alley's mouth cuts these fronts: a thing hung at s (half m wide) is moved along the wall just clear of it (the random numbers run as before)
     const onWallF=(f,s,half)=>{if(!BA)return s;const q=onFace(f,s,0,0),[x,z]=BA.clearFace(q[0],q[2],half,.15);return s+(f.tx?x-q[0]:z-q[2]);};
     const inGapF=(f,s,gaps)=>{const c=f.tx?f.x+s:f.z+s;return gaps.some(([g0,g1])=>c>g0-2&&c<g1+2);};
     /* Blade signs: vertical neon sticking out from the wall, readable from both directions (two single-sided faces). (20 Nov 2026, the owner) English, Mandarin
        (Simplified Chinese, one character per cell, top to bottom) and Russian, mixed, each quarter its own list: Old Town the most Chinese. Real words only:
        面馆 noodle house, 茶馆 tea house, 旅馆 hotel, 按摩 massage, 足疗按摩 foot massage and massage, 药房 pharmacy, 电子 electronics, 电器 electrical goods, 夜市 night market,
        维修 repair, 麻将 mahjong, 洗衣 laundry, 当铺 pawnshop, 网吧 internet cafe, 诊所 clinic, 拉面 ramen, 猫咖 / 猫咪咖啡 cat cafe; РЕМОНТ repair, АПТЕКА pharmacy,
        ГОСТИНИЦА hotel, ТЕХНИКА electronics, СВЯЗЬ telecoms, ЛАПША noodles, ЧАЙ tea, ПРАЧЕЧНАЯ laundry, КЛИНИКА clinic. A word with a number after its colour is
        used at most that many times; the cat cafe on the Avenue hangs by the street cat's home (ncz-street-pair.js CAT_HOME, the north pavement at x 100.6).
        Choosing the words draws no random numbers, so nothing else moves. */
     const bladeSets={
      avenue:[['HOTEL','#ff5bd0'],['РЕМОНТ','#7ff0ff'],['拉面','#ff5b5b'],['CYBERWARE','#7ff0ff'],['АПТЕКА','#6cff9e'],['TATTOO','#ff5bd0'],['电器','#9b7bff'],['PHO','#ffb347'],['ТЕХНИКА','#38e8ff'],['NOODLES','#ffb347'],['旅馆','#7ff0ff'],['KEBAB','#ffcf5a'],['СВЯЗЬ','#e8f0ff'],['CLINIC','#6cff9e'],['网吧','#38e8ff'],['BAR','#ff5bd0'],['ГОСТИНИЦА','#ffcf5a'],['PAWN','#ffcf5a'],['诊所','#6cff9e'],['ЧАЙ','#ffb347']],
      oldtown:[['面馆','#ff5b5b'],['茶馆','#ffb347'],['旅馆','#7ff0ff'],['按摩','#ffcf5a',1],['药房','#6cff9e'],['电子','#9b7bff'],['BAR','#ff5bd0'],['夜市','#ff5bd0'],['维修','#7ff0ff'],['麻将','#ff5b5b'],['猫咪咖啡','#ff8ad8',1],['洗衣','#e8f0ff'],['当铺','#ffcf5a'],['ЧАЙ','#ffb347'],['网吧','#38e8ff'],['诊所','#6cff9e'],['PAWN','#ffcf5a'],['拉面','#ffb347']],
      'far-south':[['足疗按摩','#ffcf5a',1],['ЛАПША','#ffb347'],['HOTEL','#ff5bd0'],['旅馆','#7ff0ff'],['ПРАЧЕЧНАЯ','#e8f0ff'],['当铺','#ffcf5a'],['TATTOO','#ff5bd0'],['КЛИНИКА','#6cff9e'],['夜市','#ff5bd0'],['PAWN','#ffcf5a'],['维修','#7ff0ff'],['BAR','#ff5bd0'],['ЧАЙ','#ffb347'],['诊所','#6cff9e'],['面馆','#ff5b5b']]};
     const bladeAt={},bladeUsed={},catCafe={done:false},CAT_X=100.6;
     function bladeWord(f,s,fi){const q=fi<2?'avenue':fi<4?'oldtown':'far-south',list=bladeSets[q],c=f.tx?f.x+s:f.z+s;
      if(q==='avenue'&&!catCafe.done&&f.nz<0&&Math.abs(c-CAT_X)<9){catCafe.done=true;return ['猫咖','#ff8ad8'];}
      for(let k=0;k<list.length;k++){const n=bladeAt[q]=(bladeAt[q]||0)+1,[w,col,max]=list[(n-1)%list.length];if(max&&(bladeUsed[w]||0)>=max)continue;bladeUsed[w]=(bladeUsed[w]||0)+1;return [w,col];}
      return list[1];}
     const flickers=[],bladeMats={},bladeWords=[];
     const CJK='"Noto Sans SC","Microsoft YaHei","PingFang SC","Noto Sans CJK SC","WenQuanYi Zen Hei","Arial","DejaVu Sans",sans-serif';
     function blade(f,s,y,fi){s=onWallF(f,s,.3);const [word,c]=bladeWord(f,s,fi),chars=[...word],turn=/[Ѐ-ӿ]/.test(word)&&chars.length>5,hh=turn?Math.max(2.8,chars.length*.52+.9):chars.length*.9+.5;bladeWords.push(word);
      // a long Russian word runs down the sign turned on its side (read with the head tilted right); everything else is stacked, one letter or character per cell
      const m=bladeMats[word]??=texMat('blade-'+word,texture('blade-'+word,128,Math.round(128*hh/1.1),(g,W,H)=>{g.fillStyle='rgba(6,6,10,.94)';g.fillRect(0,0,W,H);g.strokeStyle=c;g.lineWidth=5;g.shadowColor=c;g.shadowBlur=10;g.strokeRect(6,6,W-12,H-12);const n=chars.length;g.textAlign='center';g.textBaseline='middle';
       if(turn){const size=Math.min(W*.6,(H-36)/(n*.66));g.font='bold '+size+'px '+CJK;g.save();g.translate(W/2,H/2);g.rotate(Math.PI/2);g.shadowBlur=16;g.fillStyle=c;g.fillText(word,0,0);g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.8)';g.fillText(word,0,0);g.restore();return;}
       const size=Math.min(W*.62,(H-24)/n*.86);g.font='bold '+size+'px '+CJK;chars.forEach((ch,i)=>{const yy=12+(H-24)*(i+.5)/n;g.shadowBlur=16;g.fillStyle=c;g.fillText(ch,W/2,yy);g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.8)';g.fillText(ch,W/2,yy);});}),{glow:true});
      // The sign stands at right angles to the wall: its faces look along the street.
      const ry=faceRot(f.tx,f.tz),mid=onFace(f,s,y,1.05),parts=[];
      for(const [flip,o] of [[0,-.03],[Math.PI,.03]]){const p=B.MeshBuilder.CreatePlane('blade-sign',{width:1.1,height:hh},scene);add(p,m,[mid[0]-f.tx*o,y,mid[2]-f.tz*o],false);p.rotation.y=ry+flip;parts.push(p);}
      bbox('blade-arm',f.tx?[.06,.06,1]:[1,.06,.06],onFace(f,s,y+hh/2-.2,.5),frame);
      wallWash(c,f,s,y,4.5,hh+3,.42);if(rand()<.25)flickers.push({meshes:parts,next:2+rand()*6,off:0});}
     // Wall lamps over the sidewalks: amber sodium or cold white, each with its pool on the wet paving.
     function lamp(f,s){{const c=f.tx?f.x+s:f.z+s,m=wallScreens.find(m=>m.e.n[0]===-f.nx&&m.e.n[1]===-f.nz&&Math.abs(m.a-c)<1.45);if(m)s+=(c>=m.a?1:-1)*1.45-(c-m.a);}   // never on a wall screen (20 Nov 2026): moved just clear of it
      s=onWallF(f,s,.35);   // nor in an alley mouth (20 Nov 2026)
      const warm=rand()<.6,c=warm?'#ffb35c':'#bfe9ff';bbox('wall-lamp',f.tx?[.6,.14,.35]:[.35,.14,.6],onFace(f,s,4.4,.35),warm?amber:white);bbox('wall-lamp-arm',f.tx?[.06,.06,.4]:[.4,.06,.06],onFace(f,s,4.5,.15),frame);
      wallWash(c,f,s,3.4,6,5,.32);const g=onFace(f,s,0,1.5);floorWash(c,g[0],g[2],f.tx?5:3,f.tx?3:5,.2,.3);}
     for(const [fi,[f,gaps]] of fronts.entries())for(let s=4;s<f.len-3;s+=3.5){if(inGapF(f,s,gaps))continue;const r=rand();if(r<.2)blade(f,s,7.2+rand()*2.5,fi);else if(r<.33)lamp(f,s);}
     // Overhead cables: sagging bundles strung between facing buildings, 7-11 m up, each end on a junction box.
     const cableMat=mat('cable','#0a0a0c',{rough:.6,metal:.3});
     function cable(a,b,sag,r){const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(v(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*sag,a[2]+(b[2]-a[2])*t));}add(B.MeshBuilder.CreateTube('cable',{path:pts,radius:r,tessellation:4},scene),cableMat,[0,0,0]);}
     function span(a,b,n){if(BA){a=BA.clearFace(a[0],a[1],.25,.15);b=BA.clearFace(b[0],b[1],.25,.15);}   // a cable's end (its junction box) on wall, not in an alley mouth (20 Nov 2026)
      if(LEGACY_ZONES.some(z=>Math.hypot((a[0]+b[0])/2-z.position[0],(a[1]+b[1])/2-z.position[1])<8))return;for(let i=0;i<n;i++){const A=[a[0],7+rand()*4,a[1]],Bp=[b[0],7+rand()*4,b[1]];cable(A,Bp,.6+rand()*1.2,.025+rand()*.02);bbox('junction-box',[.35,.45,.35],A,frame);bbox('junction-box',[.35,.45,.35],Bp,frame);}}
     for(let z=-118;z<-24;z+=8+rand()*5)span([51.05,z],[70.95,z+(rand()-.5)*6],2+Math.floor(rand()*2));
     for(let z=-136;z>-212;z-=8+rand()*5)span([51.05,z],[70.95,z+(rand()-.5)*6],2+Math.floor(rand()*2));   // Far South
     for(let x=6;x<150;x+=9+rand()*6){if(x>49&&x<73)continue;span([x,-19.95],[x+(rand()-.5)*6,-5.05],1+Math.floor(rand()*2));}
     for(let x=16;x<50;x+=7+rand()*4)span([x,-120.95],[x+(rand()-.5)*4,-116.05],1+Math.floor(rand()*2));
     for(let z=-114;z<-94;z+=6+rand()*3)span([37.55,z],[43.95,z+(rand()-.5)*3],1);
     for(let x=A[0]+4;x<A[1]-2;x+=7+rand()*5)if(Math.abs(x-DOOR.x)>5)span([x,A[3]-.2],[x+(rand()-.5)*3,A[2]+.2],1+Math.floor(rand()*2));
     // Keep the downstream puddle sequence stable after retiring the eight
     // lettering canvases (3 stencil lines and 10 painted lines).
     for(let i=0;i<8*1502+3*10+10*28;i++)rand();
     // Wet streets: more dark mirror puddles on the higher settings.
     for(let i=0;i<(low?0:26);i++){const r=[S.main,S.avenue,S.road,S.pad,S.passage][i%5],x=r[0]+2+rand()*(r[1]-r[0]-4),z=r[2]+2+rand()*(r[3]-r[2]-4);const p=add(B.MeshBuilder.CreateDisc('puddle',{radius:.6+rand()*1.6,tessellation:16},scene),puddle,[x,.026,z]);p.rotation.x=Math.PI/2;p.scaling.y=.5+rand()*.4;}
     // Landing pad: four wall floodlights, cold white, lighting the pad and the Kestrel's surroundings.
     for(const [x,z,f] of [[13.4,-100,{x:12.88,z:-106,tx:0,tz:1,nx:1,nz:0}],[13.4,-91,{x:12.88,z:-106,tx:0,tz:1,nx:1,nz:0}],[19,-86.4,{x:13,z:-85.88,tx:1,tz:0,nx:0,nz:-1}],[30,-105.6,{x:13,z:-106.12,tx:1,tz:0,nx:0,nz:1}]]){const s=f.tx?x-f.x:z-f.z;box('pad-flood',f.tx?[1.2,.5,.4]:[.4,.5,1.2],onFace(f,s,6.5,.3),white);wallWash('#cfefff',f,s,5,8,7,.35);const g=onFace(f,s,0,5);floorWash('#cfefff',g[0],g[2],11,11,.14,.42);}
     // The District's front stays discreet: a dim violet pool on the wet alley floor at its door.
     {const [dx,dz]=toWorld(0,18.4);floorWash('#9b7bff',dx,dz,6,3,.035,.35);}
     // Rain: streaks that follow the camera outdoors and stop inside the District. Off on low quality.
     let rain=null;
     if(!low&&B.ParticleSystem){const drop=texture('raindrop',8,64,(g,W,H)=>{g.clearRect(0,0,W,H);const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(190,225,255,0)');gr.addColorStop(1,'rgba(190,225,255,.85)');g.fillStyle=gr;g.fillRect(W/2-1.5,0,3,H);});drop.hasAlpha=true;
      const hi=quality==='high'||quality==='ultra';rain=new B.ParticleSystem('ncz-rain',hi?3200:1700,scene);rain.particleTexture=drop;rain.emitter=v(31,0,-96);rain.minEmitBox=v(-24,12,-24);rain.maxEmitBox=v(24,17,24);rain.direction1=v(-.8,-24,-.4);rain.direction2=v(-.3,-28,.4);rain.minLifeTime=rain.maxLifeTime=.72;rain.minSize=.03;rain.maxSize=.045;rain.minScaleX=rain.maxScaleX=1;rain.minScaleY=11;rain.maxScaleY=15;rain.billboardMode=B.ParticleSystem.BILLBOARDMODE_STRETCHED;rain.color1=new B.Color4(.55,.72,.85,.3);rain.color2=new B.Color4(.45,.62,.78,.2);rain.colorDead=new B.Color4(.4,.5,.6,0);rain.emitRate=hi?3400:1800;rain.blendMode=B.ParticleSystem.BLENDMODE_ADD;rain.start();}
     weather={flickers,rain,rainRate:rain?.emitRate||0,bladeWords};
     target=saved;}
    return {clubCtl,streamDistricts,weather,city,pointers,litSpots};})();
    // The District's front: a small backlit plaque, violet trim round the reinforced door and a second camera.
    {const saved=target;target=districtRoot;
     neon('district-plaque',['THE DARKNET DISTRICT'],['#c9b4ff'],2.3,.32,[0,4.05,19.6],0,'rgba(8,6,14,.94)',true);
     const trim=glowMat('violet-trim','#6c44b8',.6);box('district-trim',[6,.035,.035],[0,3.56,19.62],trim);for(const sx of [-1,1])box('district-trim',[.035,3.56,.035],[sx*2.96,1.78,19.62],trim);
     box('camera-arm-2',[.06,.06,.6],[3.4,3.95,19.6],frame);box('camera-body-2',[.25,.2,.45],[3.4,3.85,19.28],frame);box('camera-led-2',[.05,.05,.02],[3.4,3.85,19.04],red);
     target=saved;}

    const {batches=new Map(),screens=[],skyShells=[],nightlife=null,alleyLife=null,streetPair:streetPair0=null,alleySteam=[],drones=[],rooftop=null}=sc;
    // inside the District: Reverie, Lace or the cat when a placement puts them there (ncz-street-pair.js: nothing is loaded otherwise)
    const streetPair=streetPair0||(area==='interior'&&root.VoidStreetPair?root.VoidStreetPair.start({B,scene,parent,quality,where:{scene:'interior'}}):null);
    const foodStand=wantStreet&&QK&&FS?FS.build({B,scene,parent,quarter:QK,quality,instance:modelInstance}):null;
    for(const [m,b] of batches){const mesh=new B.Mesh('ncz-batch',scene),vd=new B.VertexData();vd.positions=b.p;vd.normals=b.n;vd.uvs=b.u;vd.indices=b.i;vd.applyToMesh(mesh);mesh.material=m;mesh.parent=parent;mesh.isPickable=false;if(wantStreet)mesh.freezeWorldMatrix();}
    // Merge static meshes by material to keep draw calls low.
    // (by side orientation too: Babylon refuses to merge a model file's meshes with built ones, and the whole material stayed unmerged; night QA 20 Nov 2026)
    // Retain only the actual post-merge street surfaces for NPC ground probes.
    const streetFloors=[];
    for(const [m,all] of staticMeshes)for(const list of Object.values(all.reduce((o,x)=>{(o[x.sideOrientation]=o[x.sideOrientation]||[]).push(x);return o;},{})))if(list.length>1){const merged=B.Mesh.MergeMeshes(list,true,true,undefined,false,false);if(merged){merged.parent=parent;merged.material=m;merged.isPickable=false;if(area==='street')merged.freezeWorldMatrix();
     if(m===mats.asphalt||m===mats.paving)streetFloors.push(merged);
     if(podLamp&&/^ncz-(berth-seal|tesana-pod-(paint|fabric|rib|vent|facade|lining)|pod-mattress)$/.test(m.name)){
      podLamp.includedOnlyMeshes.push(merged);
     }
     // The wall modules' own metals are used only in the hallway:
     // take the room lamps (which stand behind walls) off those meshes.
     if(/^ncz-kit_(gunmetal|steel|paint)$/.test(m.name))for(const l of lights.slice(3))if(l!==lights[5]&&l!==podLamp)l.excludedMeshes.push(merged);   /* the shop lamp (sixth) may light the shop's walls */}}
    else if(list.length===1&&(m===mats.asphalt||m===mats.paving))streetFloors.push(list[0]);
    Object.freeze(streetFloors);
    finishLounge?.();
    let lastTick=null;
    // Outdoors only: street people behind a building are not drawn or animated, far ones are simplified (street-sight.js).
    const sight=area==='street'&&root.VoidStreetSight?root.VoidStreetSight.start({scene}):null;
    // The checkpoints at this quarter's edges (ncz-gates.js): gatehouses, doors, scan beams, guards. The District's entrance is Old Town's.
    const gates=QK&&root.VoidGates?root.VoidGates.build({B,scene,parent,quality,quarter:QK,instance:modelInstance,actorPeople:()=>streetPair?.made?.people}):null;
    if(QK&&QK!=='oldtown')districtRoot.setEnabled(false);
    // A little more coloured light where the street is dark (ncz-street-glow.js, 18 Nov 2026): emissive fixtures and ground pools, no real lights.
    const streetGlow=area==='street'&&wantStreet&&root.VoidStreetGlow?root.VoidStreetGlow.start({B,scene,parent,quality,quarter:QK,lit:litSpots,spill}):null;
    // Crosswalks (crosswalks.js, the owner 20 Nov 2026): one merged mesh of worn zebra paint and stop lines per quarter, plus signal posts and their icons at junctions and gates.
    const crosswalks=QK&&wantStreet&&root.VoidCrosswalks?root.VoidCrosswalks.build({B,scene,parent,quality,quarter:QK,road:mats.asphalt}):null;
    // The back alleys, bays, yards and fire escapes behind the housing (ncz-backalleys.js, the owner 20 Nov 2026): one merged mesh per material for the quarter.
    const backAlleys=QK&&wantStreet&&BA&&BA.build?BA.build({B,scene,parent,quality,quarter:QK,base,murals,spill}):null;
    if(spill&&crosswalks){
      const lines=scene.meshes.find(m=>m.parent===parent&&m.name==='ncz-crosswalks')?.material;
      if(lines){
        lines.emissiveTexture=null;lines.emissiveColor=B.Color3.Black();
        spill.receivers.push(lines);
      }
    }
    if(spill?.sources.length)textures.push(illuminateStreet(B,scene,spill.receivers,spill.sources,low));
    function atmosphere(time,dt){const cam=scene.activeCamera?.globalPosition,inClub=!!cam&&!!clubCtl&&clubCtl.inside(cam),inside=inClub||!!cam&&(zone({x:cam.x,z:cam.z}).area==='district'||MK.inside(cam));applyLook(inside&&!inClub);const sky=inClub?clubSky:inside?indoor:outdoor,key=inClub?'club':inside?'district':'street';
     if(ambient){ambient.intensity+=(sky.intensity-ambient.intensity)*Math.min(1,dt*3);if(key!==wasInside){if(sky.diffuse)ambient.diffuse=sky.diffuse;if(sky.ground&&ambient.groundColor)ambient.groundColor=sky.ground;wasInside=key;}}
     // Haze: thicker and violet inside the club, the street's teal fog everywhere else.
     if(clubCtl){const f=Math.min(1,dt*2),d=inClub?.017:previous.fogDensity===undefined?.0028:.0028;scene.fogDensity+=(d-scene.fogDensity)*f;scene.fogColor=B.Color3.Lerp(scene.fogColor,inClub?new B.Color3(.1,.04,.15):new B.Color3(.075,.155,.17),f);clubCtl.tick(cam,dt,time);}
     streamDistricts(cam);
     city.live.get('milked')?.tick?.(cam,dt,time);
     if(weather?.rain&&cam){weather.rain.emitter.x=cam.x;weather.rain.emitter.z=cam.z;weather.rain.emitRate=inside?0:weather.rainRate;}
     for(const fl of weather?.flickers||[]){if(fl.off>0){fl.off-=dt;if(fl.off<=0)for(const m of fl.meshes)m.isVisible=true;}else if(time>fl.next){fl.off=.05+Math.random()*.12;fl.next=time+2+Math.random()*7;for(const m of fl.meshes)m.isVisible=false;}}
     for(const s of screens)if(time>s.next){s.mesh.material=adMat(nextAd());s.next=time+9+Math.random()*4;}}
    let wasInside=null;
    const rangeLookout=wantStreet&&modelInstance?root.VoidRangeLookout?.start({scene,parent,quarter:QK,instance:modelInstance,residents:alleyLife}):null;
    function tick(time,player){if(nearby.length)streamNear(player);const dt=lastTick===null?0:Math.min(.1,Math.max(0,time-lastTick));lastTick=time;lightCheck?.();if(skyShells[1])skyShells[1].rotation.y+=dt*.0035;vrTick(dt);etiquette.tick(dt);doors.tick(dt);terminal.tick(dt);podScreen.tick(dt);arcade?.tick(time);nightlife?.tick(dt);alleyLife?.tick(dt);rangeLookout?.tick(dt);foodStand?.tick(dt);streetPair?.tick(dt);streetGlow?.tick(dt);adScreens?.tick(dt);rooftop?.tick(dt);atmosphere(time,dt);gates?.tick(dt,time);sight?.tick();for(const d of drones){d.n.position.set(d.x+Math.sin(time*.3+d.phase)*6,9+Math.sin(time*1.3+d.phase)*.4,d.z+Math.cos(time*.21+d.phase)*4);d.n.rotation.y=time*.3+d.phase;}}
    /* Called by the loader before the loading screen lifts (17 Nov 2026, docs/development/SMOOTHNESS_AUDIT.md): NULL is built now instead of when the player first walks within 70 m,
       and every material is given the light slots the glTF loader would give it at its next model (asset-pipeline.js settleLights). Both used to happen in the
       middle of the walk from the District's door: the club's build, then a few seconds later every shader in view compiled again. Nothing drawn changes. */
    let lightCheck=null;   // keepLights' per-frame check once the street is prepared
    // Checkpoints can open before the city's textures finish streaming. Null
    // albedo on a white PBR base looks like gray paint. A pending bump map can
    // also make Babylon skip a mesh entirely. Keep the same UVs and geometry.
    const starters=new Map();
    function stageMaps(material){
      if(!material?.getActiveTextures||material.alpha!==1)return;
      for(const slot of ['diffuseTexture','albedoTexture','bumpTexture','emissiveTexture','metallicTexture']){
        const map=material[slot];
        if(!map?.url||!map.url.includes('/textures/ncz/')&&!map.url.includes('/textures/district-interior/')||map.isReady())continue;
        let interim=null;
        if(slot==='diffuseTexture'||slot==='albedoTexture'){
          const id=map.url.split('/').pop().split('-color.jpg')[0];
          if(Object.hasOwn(streetMips,id)){
            const key=id+":"+map.uScale+":"+map.vScale;
            if(!starters.has(key)){
              const mip=streetPrimer(B,scene,id);
              mip.uScale=map.uScale;mip.vScale=map.vScale;
              textures.push(mip);starters.set(key,mip);
            }
            interim=starters.get(key);
          }
        }
        material[slot]=interim;
        map.onLoadObservable.addOnce(()=>{if(!disposed&&material[slot]===interim)material[slot]=map;});
      }
    }
    if(wantStreet){
      for(const material of owned)stageMaps(material);
      stageMaps(backAlleys?.floorMaterial);
      stageMaps(gates?.floorMaterial);
    }
    async function prepare(){if(!wantStreet)return;try{if(clubCtl)await clubCtl.prepare();if(disposed)return;nightlife?.prewarm?.();alleyLife?.prewarm?.();lightCheck=root.VoidAssets?.keepLights?.(scene)||null;if(clubCtl)await clubCtl.warm(()=>scene.whenReadyAsync());if(!disposed)await nightlife?.warm?.(()=>scene.whenReadyAsync());}catch(e){console.warn('[NeoChinatown] street not prepared early',e);}}
    return {streetFloors,requestShip:sc.requestShip,bladeWords:weather?.bladeWords||[],rooftop:sc.rooftop||null,wallScreens:sc.wallScreens||[],tick,prepare,city,nightlife,alleyLife,foodStand,streetPair,streetGlow,crosswalks,backAlleys,sight,doors,etiquette,gates,quarter:QK,adScreens,dispose(){disposed=true;pointers?.dispose();adScreens?.dispose();foodStand?.dispose();rooftop?.dispose();sight?.dispose();gates?.dispose();clubCtl?.dispose();nightlife?.dispose();rangeLookout?.dispose();alleyLife?.dispose();streetPair?.dispose();streetGlow?.dispose();crosswalks?.dispose();backAlleys?.dispose();for(const ps of alleySteam)ps.dispose();for(const live of city.live.values())live.dispose();city.live.clear();districtRoot.dispose();for(const l of lights)l.dispose();for(const t of textures)t.dispose();for(const m of owned)m.dispose(false,true);scene.clearColor=previous.clear;scene.fogMode=previous.fogMode;scene.fogDensity=previous.fogDensity;scene.fogColor=previous.fogColor;if(sun&&lightState.sun!=null)sun.intensity=lightState.sun;if(ambient&&lightState.ambient!=null)ambient.intensity=lightState.ambient;weather?.rain?.dispose();ip.exposure=previous.exposure;ip.contrast=previous.contrast;if(previous.env!=null)scene.environmentIntensity=previous.env;if(ambient){if(lightState.diffuse)ambient.diffuse=lightState.diffuse;if(lightState.ground&&ambient.groundColor)ambient.groundColor=lightState.ground;}}};
  }
  // Licensed models (docs/VOID_RUNNER_ASSET_LICENSES.md) dressing the District; loaded before build().
  // The security vestibule's pieces (made in Blender by tools/assets/kit/build_kit.py --interior; docs/development/DISTRICT_INTERIOR.md). 'entry:' models belong to BOTH areas, like the vestibule itself.
  const entryModels={'entry:reader':{src:'assets/models/district/reader.glb',scale:1},'entry:leaf':{src:'assets/models/district/leaf.glb',scale:1},'entry:district_vestibule_wall_6m':{src:'assets/models/district-interior/district_vestibule_wall_6m.glb',scale:1},'entry:district_vestibule_ceiling_6m':{src:'assets/models/district-interior/district_vestibule_ceiling_6m.glb',scale:1},'entry:district_vestibule_floor_6m':{src:'assets/models/district-interior/district_vestibule_floor_6m.glb',scale:1},'entry:district_door_portal_6m':{src:'assets/models/district-interior/district_door_portal_6m.glb',scale:1},'entry:district_scanner_arch_5m':{src:'assets/models/district-interior/district_scanner_arch_5m.glb',scale:1},'entry:district_scanner_kiosk_1m':{src:'assets/models/district-interior/district_scanner_kiosk_1m.glb',scale:1}};
  // The hallway's pieces (phase B of the interior rebuild): interior only.
  const hallModels={'district:hall_wall_2m_a':{src:'assets/models/district-interior/district_hall_wall_2m_a.glb',scale:1},'district:hall_wall_2m_b':{src:'assets/models/district-interior/district_hall_wall_2m_b.glb',scale:1},'district:hall_wall_2m_c':{src:'assets/models/district-interior/district_hall_wall_2m_c.glb',scale:1},'district:hall_wall_2m_d':{src:'assets/models/district-interior/district_hall_wall_2m_d.glb',scale:1},'district:hall_wall_1m':{src:'assets/models/district-interior/district_hall_wall_1m.glb',scale:1},'district:hall_pilaster_05m':{src:'assets/models/district-interior/district_hall_pilaster_05m.glb',scale:1},'district:hall_ceiling_4m':{src:'assets/models/district-interior/district_hall_ceiling_4m.glb',scale:1}};
  const podModels={'district:aisle':{src:'assets/models/district/aisle.glb',scale:1},'district:pod_facade_3m':{src:'assets/models/district-interior/district_pod_facade_3m.glb',scale:1}};
  const shopModels={'district:booth':{src:'assets/models/district/booth.glb',scale:1},'district:oxygen':{src:'assets/models/district/oxygen.glb',scale:1},'district:dispenser':{src:'assets/models/district/dispenser.glb',scale:1},'district:service-terminal':{src:'assets/models/district/service-terminal.glb',scale:1},'district:scanner_kiosk_1m':{src:'assets/models/district-interior/district_scanner_kiosk_1m.glb',scale:1},'district:shop_counter_8m':{src:'assets/models/district-interior/district_shop_counter_8m.glb',scale:1},'district:shop_bookshelf_3m':{src:'assets/models/district-interior/district_shop_bookshelf_3m.glb',scale:1},'district:shop_gearwall_3m':{src:'assets/models/district-interior/district_shop_gearwall_3m.glb',scale:1},'district:tube_light_2m':{src:'assets/models/district-interior/district_tube_light_2m.glb',scale:1}};
  const arcadeModels={'district:cabinet':{src:'assets/models/district/cabinet.glb',scale:1},'district:arcade_cabinet_1m':{src:'assets/models/district-interior/district_arcade_cabinet_1m.glb',scale:1},'district:arcade_stool_1m':{src:'assets/models/district-interior/district_arcade_stool_1m.glb',scale:1},'district:arcade_change_1m':{src:'assets/models/district-interior/district_arcade_change_1m.glb',scale:1}};
  const vrModels={'district:cradle':{src:'assets/models/district/cradle.glb',scale:1},'district:concourse':{src:'assets/models/district/concourse.glb',scale:1},'district:vr_rack_1m':{src:'assets/models/district-interior/district_vr_rack_1m.glb',scale:1}};
  const hallModels2={'district:shop_gun_rifle':{src:'assets/models/district-interior/district_shop_gun_rifle.glb',scale:1},'district:shop_gun_smg':{src:'assets/models/district-interior/district_shop_gun_smg.glb',scale:1},'district:shop_gun_shotgun':{src:'assets/models/district-interior/district_shop_gun_shotgun.glb',scale:1},'district:shop_gun_pistol':{src:'assets/models/district-interior/district_shop_gun_pistol.glb',scale:1},'district:hall_wall_2m_ka':{src:'assets/models/district-interior/district_hall_wall_2m_ka.glb',scale:1},'district:hall_wall_2m_kb':{src:'assets/models/district-interior/district_hall_wall_2m_kb.glb',scale:1},'district:hall_wall_2m_kc':{src:'assets/models/district-interior/district_hall_wall_2m_kc.glb',scale:1},'district:hall_wall_2m_kd':{src:'assets/models/district-interior/district_hall_wall_2m_kd.glb',scale:1},'district:hall_wall_1m_k':{src:'assets/models/district-interior/district_hall_wall_1m_k.glb',scale:1},'district:hall_pilaster_05m_k':{src:'assets/models/district-interior/district_hall_pilaster_05m_k.glb',scale:1},'district:hall_wall_4m_a':{src:'assets/models/district-interior/district_hall_wall_4m_a.glb',scale:1},'district:hall_services_4m':{src:'assets/models/district-interior/district_hall_services_4m.glb',scale:1},'district:hall_header_4m':{src:'assets/models/district-interior/district_hall_header_4m.glb',scale:1},'district:hall_header_5m':{src:'assets/models/district-interior/district_hall_header_5m.glb',scale:1},'district:hall_header_6m':{src:'assets/models/district-interior/district_hall_header_6m.glb',scale:1},'district:prop_crates_1m':{src:'assets/models/district-interior/district_prop_crates_1m.glb',scale:1},'district:prop_bench_2m':{src:'assets/models/district-interior/district_prop_bench_2m.glb',scale:1}};
  const models={...entryModels,...hallModels,...hallModels2,...podModels,...shopModels,...arcadeModels,...vrModels,'crowd:npc-security':{src:'assets/models/crowd/npc-security.glb',background:true},'crowd:npc-club-f':{src:'assets/models/crowd/npc-club-f.glb',background:true},   /* the VR booth players Cade and Lumi (district-people.js figure; before 18 Nov 2026 vr-player-a/b) */'district:couch':{src:'assets/models/district/couch.glb',scale:.5},'district:bin':{src:'assets/models/district/bin.glb',scale:.6},'district:chair':{src:'assets/models/district/chair.glb',scale:1},
   // Purchased vending machine (CGTrader, Royalty Free no AI): kept out of the public repository; the live site gets it,
   // encrypted, from the private asset repository (tools/assets/build-pages.cjs). Without it the built machines stay.
   'district:vending-neon':{src:'assets/models/district/vending-neon.vrpak',scale:1},
   // Purchased Cyberpunk City pack (CGTrader #4757767, Royalty Free no AI; upgraded blocks above): kept out of the
   // public repository; the live site gets it, encrypted, from the private asset repository. Without it the block
   // keeps its built buildings.
   'ncz:marquee':{src:'assets/models/district/marquee.glb',scale:1},
   'ncz:stack':{src:'assets/models/district/stack.glb',scale:1},
   'ncz:stage':{src:'assets/models/district/stage.glb',scale:1},
   'ncz:bulkhead':{src:'assets/models/district/bulkhead.glb',scale:1},
   'ncz:building5':{src:'assets/models/ncz/building5.vrpak'},'ncz:storefronts':{src:'assets/models/ncz/storefronts.vrpak'},
   // The Outskirts' purchased packs (CGTrader, Royalty Free, NO AI use, no redistribution; docs/VOID_RUNNER_ASSET_LICENSES.md): 20 ft containers and dirty solar panels. Private repository only; without them ncz-containers.js builds its own.
   'ncz:outskirts-containers':{src:'assets/models/ncz/outskirts-containers.vrpak'},'ncz:outskirts-solar':{src:'assets/models/ncz/outskirts-solar.vrpak'},'ncz:outskirts-dish':{src:'assets/models/ncz/outskirts-dish.vrpak'}};
  // The models one environment needs: the street's city pack, or the District's furniture and VR players.
  let warmedStreet=false;
  function warmStreetSurfaces(){
    if(warmedStreet||!base||!root.Image)return;
    warmedStreet=true;
    for(const surface of ['brick','road','road-cracked','sidewalk','concrete-old']){
      for(const map of ['color','normal']){
        const image=new Image();
        image.src=new URL('assets/textures/ncz/'+surface+'-'+map+'.jpg',base).href;
      }
    }
  }
  function modelsFor(area='all',quarter=null){
    if(area==='street')warmStreetSurfaces();
    if(area==='all')return models;
    const containerYard=!quarter||quarter==='outskirts'||quarter==='far-south';
    return Object.fromEntries(Object.entries(models).filter(([key])=>{
      // Without a quarter callers request the complete street inventory.
      if(key==='ncz:marquee')return area==='street'&&(!quarter||quarter==='oldtown'&&!!club);
      if(key==='ncz:stack'||key==='ncz:stage')return area==='street'&&(!quarter||quarter==='oldtown'&&!!club&&!club.hasPack());
      if(key==='ncz:bulkhead')return area==='street'&&(!quarter||quarter==='far-south');
      if(key.startsWith('entry:'))return true;
      if(area!=='street')return !key.startsWith('ncz:');
      return key.startsWith('ncz:')&&(containerYard||!key.startsWith('ncz:outskirts-'));
    }));
  }
  const api={oldTownPavementSpecs,buildOldTownFreightGround,padShipRequest,configuredKiosks,withKiosks,layout,layoutByArea,build,models,modelsFor,toWorld,zone,streets,footprints,milked:MK,door:DOOR,districts,taxiZones,cityBox,arcade:ARCADE,quarters:QT};if(typeof module!=='undefined')module.exports={...api,behindBriefingWall,briefingInvited,briefingApproach,alleyPaint,paintedLanes,sideArt,streetIrradiance,westServiceWall};else root.VoidNeoChinatown=api;
})(globalThis);
